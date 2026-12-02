import { CLASSES } from "./data/classes.js";
import { MULTIPLAYER_CARDS, MULTIPLAYER_DECK_IDS } from "./data/multiplayer.js";
import { clone } from "./models.js";
import { RNG, randomSeed } from "./rng.js";

export { MULTIPLAYER_CARDS, MULTIPLAYER_DECK_IDS };

function makeSlot() {
  return { nome: "", class_id: "guerreiro", pronto: false, conectado: false };
}

function makeMpPlayer(name, classId) {
  const definition = CLASSES[classId] || CLASSES.guerreiro;
  return {
    name: name || definition.name,
    class_id: definition.id,
    max_hp: definition.max_hp,
    hp: definition.max_hp,
    deck: [...MULTIPLAYER_DECK_IDS],
    draw_pile: [],
    discard_pile: [],
    hand: [],
    energy: 3,
    block: 0,
    statuses: { forca: 0, vulneravel: 0, fraqueza: 0 },
    potions: [],
    relics: [definition.start_relic],
    gold: 0,
    ready: false,
    connected: true,
  };
}

function makeEnemy(index, pvp, playerCount) {
  const names = ["Goblin de Treino", "Lobo da Fronteira", "Cultista Fanático", "Guardião Infernal"];
  const hp = Math.trunc((34 + index * 14) * (0.8 + 0.2 * playerCount));
  return {
    id: `mp_inimigo_${index}`,
    name: names[index % names.length],
    hp,
    max_hp: hp,
    block: 0,
    statuses: { vulneravel: 0, forca: 0 },
    damage: 5 + index * 2,
  };
}

function result(ok, messages, payload = null) {
  return { ok, messages, payload };
}

export class MultiplayerGame {
  constructor(options = {}) {
    this.mode = options.mode || "local";
    this.seed = options.seed ?? randomSeed();
    this.rng = new RNG(this.seed);
    this.max_players = Math.max(2, Math.min(4, Math.trunc(Number(options.maxPlayers) || 2)));
    this.pvp = Boolean(options.pvp);
    this.state = {
      players: [],
      active_index: 0,
      enemies: [],
      turn: 1,
      status: "lobby",
      log: [],
      gold: 0,
      floor: 0,
      max_players: this.max_players,
      pvp: this.pvp,
      draft_options: [],
      drafted: {},
    };
    this.lobby = {
      max_players: this.max_players,
      slots: Array.from({ length: this.max_players }, makeSlot),
      started: false,
    };

    const names = [...(options.playerNames || ["Jogador 1", "Jogador 2"])];
    const classes = [...(options.playerClasses || ["guerreiro", "mago"])];
    while (names.length < this.max_players) names.push(`Jogador ${names.length + 1}`);
    while (classes.length < this.max_players) classes.push(classes[classes.length - 1] || "guerreiro");

    if (["local", "hotseat"].includes(this.mode)) {
      for (let index = 0; index < this.max_players; index += 1) {
        const player = makeMpPlayer(names[index], classes[index]);
        player.ready = true;
        this.state.players.push(player);
        this.lobby.slots[index] = {
          nome: player.name,
          class_id: player.class_id,
          pronto: true,
          conectado: true,
        };
      }
      this.lobby.started = true;
      this.startCombat();
    }
  }

  get status() {
    return this.state.status;
  }

  get active() {
    if (!this.state.players.length) return null;
    return this.state.players[this.state.active_index % this.state.players.length];
  }

  snapshot() {
    return clone({ state: this.state, lobby: this.lobby });
  }

  applySnapshot(data) {
    const source = data?.state && data?.lobby ? data : data || {};
    if (source.state) this.state = clone(source.state);
    if (source.lobby) this.lobby = clone(source.lobby);
    this.max_players = Math.trunc(Number(this.state.max_players) || this.max_players);
    this.pvp = Boolean(this.state.pvp);
  }

  addPlayer(name, classId, connected = true) {
    if (this.state.players.length >= this.max_players) return false;
    if (this.lobby.slots.some((slot) => slot.nome === name && slot.nome)) return false;
    const player = makeMpPlayer(name, classId);
    this.state.players.push(player);
    const index = this.state.players.length - 1;
    this.lobby.slots[index] = {
      nome: player.name,
      class_id: player.class_id,
      pronto: false,
      conectado: connected,
    };
    this.state.log.push(`${player.name} entrou na sala como ${player.class_id}.`);
    return true;
  }

  removePlayer(index) {
    if (index < 0 || index >= this.state.players.length) return false;
    if (this.state.status === "lobby") {
      const [player] = this.state.players.splice(index, 1);
      this.lobby.slots.splice(index, 1);
      this.lobby.slots.push(makeSlot());
      this.state.log.push(`${player.name} saiu da sala.`);
      return true;
    }
    if (this.state.players[index]) {
      this.state.players[index].hp = 0;
      this.state.players[index].ready = false;
      if (this.lobby.slots[index]) this.lobby.slots[index].conectado = false;
      this.state.log.push(`${this.state.players[index].name} desconectou.`);
      this.checkFinish();
      return true;
    }
    return false;
  }

  setPlayerConnected(index, connected) {
    const player = this.state.players[index];
    if (!player) return false;
    player.connected = Boolean(connected);
    if (index < this.lobby.slots.length) this.lobby.slots[index].conectado = Boolean(connected);
    if (!connected && this.state.status === "playing" && index === this.state.active_index) {
      player.discard_pile.push(...player.hand.splice(0));
      const next = this.nextIndex(index);
      this.state.active_index = next;
      const nextPlayer = this.state.players[next];
      if (nextPlayer && next !== index) {
        nextPlayer.energy = 3;
        nextPlayer.hand = [];
        this.drawCards(nextPlayer, 3);
      }
      this.state.turn += 1;
    }
    this.state.log.push(`${player.name} ${connected ? "reconectou" : "perdeu a conexÃ£o"}.`);
    return true;
  }

  setReady(index, ready = true) {
    if (index < 0 || index >= this.lobby.slots.length) return result(false, ["Slot inválido."]);
    this.lobby.slots[index].pronto = Boolean(ready);
    if (index < this.state.players.length) this.state.players[index].ready = Boolean(ready);
    this.state.log.push(
      `${this.lobby.slots[index].nome || "Jogador"} está ${ready ? "pronto" : "não pronto"}.`,
    );
    return result(true, [`Pronto: ${Boolean(ready)}.`]);
  }

  allReady() {
    return (
      this.state.players.length >= 2 &&
      this.state.players.every((player) => player.ready) &&
      this.lobby.slots.filter((slot) => slot.conectado).every((slot) => slot.pronto)
    );
  }

  startLobby() {
    if (this.state.players.length < 2) {
      return result(false, ["São necessários pelo menos 2 jogadores."]);
    }
    if (this.state.players.some((player) => !player.ready)) {
      return result(false, ["Todos precisam estar prontos."]);
    }
    if (this.state.players.some((player) => player.connected === false)) {
      return result(false, ["All players must be connected."]);
    }
    for (const player of this.state.players) player.ready = true;
    for (const slot of this.lobby.slots) {
      if (slot.nome) {
        slot.pronto = true;
        slot.conectado = true;
      }
    }
    this.lobby.started = true;
    this.startCombat();
    return result(true, ["Sala iniciada."]);
  }

  startCombat() {
    this.state.enemies = [0, 1].map((index) =>
      makeEnemy(index, this.pvp, this.state.players.length),
    );
    this.state.turn = 1;
    this.state.active_index = 0;
    this.state.status = "playing";
    this.state.draft_options = [];
    this.state.drafted = {};
    for (const player of this.state.players) {
      // Cada jogador mantém seu próprio ciclo de compra e descarte.
      player.draw_pile = this.rng.shuffle([...player.deck]);
      player.discard_pile = [];
      player.hand = [];
      player.energy = 3;
      player.block = 0;
    }
    if (this.active) this.drawCards(this.active, 3);
    this.state.log.push(
      `Combate iniciado. ${this.pvp ? "Turnos alternados entre jogadores." : "Cooperação!"}`,
    );
    this.state.log.push("PASSAR TURNO: clique em PRÓXIMO JOGADOR ou use a ação End Turn.");
  }

  drawCards(player, amount = 3) {
    for (let count = 0; count < amount; count += 1) {
      if (!player.draw_pile.length && player.discard_pile.length) {
        player.draw_pile = this.rng.shuffle(player.discard_pile.splice(0));
      }
      if (!player.draw_pile.length) break;
      player.hand.push(player.draw_pile.pop());
    }
  }

  targetFor(targetIndex, playerIndex) {
    const alive = this.state.enemies.filter((enemy) => Number(enemy.hp) > 0);
    if (!alive.length) return null;
    if (targetIndex !== null && targetIndex !== undefined) {
      const target = this.state.enemies[Number(targetIndex)];
      if (target && Number(target.hp) > 0) return target;
    }
    return alive[0];
  }

  playCard(playerIndex, handIndex, targetIndex = null, force = false, rhythmBonus = 0) {
    if (this.state.status !== "playing") return result(false, ["A sala ainda não iniciou."]);
    if (!force && playerIndex !== this.state.active_index) {
      return result(false, [`É a vez de ${this.active?.name || "ninguém"}.`]);
    }
    if (playerIndex < 0 || playerIndex >= this.state.players.length) {
      return result(false, ["Jogador inválido."]);
    }
    const player = this.state.players[playerIndex];
    if (handIndex < 0 || handIndex >= player.hand.length) {
      return result(false, ["Carta inválida."]);
    }
    const cardId = player.hand[handIndex];
    const card = MULTIPLAYER_CARDS[cardId];
    if (player.energy < 1) return result(false, ["Energia insuficiente."]);
    player.hand.splice(handIndex, 1);
    player.discard_pile.push(cardId);
    player.energy -= 1;
    const messages = [`${player.name} jogou ${card.name}.`];
    const forceValue = Number(player.statuses.forca || 0);
    const rhythmDamage = rhythmBonus > 0 ? 2 : 0;
    if (rhythmDamage) messages.push("Ritmo perfeito: +2 no primeiro golpe!");
    if (this.pvp) {
      const opponents = this.state.players
        .map((_, index) => index)
        .filter((index) => index !== playerIndex);
      const targetIndexValue =
        targetIndex !== null && targetIndex !== undefined
          ? Number(targetIndex)
          : opponents[0] ?? playerIndex;
      if (
        targetIndexValue >= 0 &&
        targetIndexValue < this.state.players.length &&
        targetIndexValue !== playerIndex
      ) {
        const target = this.state.players[targetIndexValue];
        const damage = Number(card.damage || 0) + forceValue;
        for (let hit = 0; hit < Number(card.hits || 1); hit += 1) {
          const hitDamage = damage + (hit === 0 ? rhythmDamage : 0);
          const blocked = Math.min(target.block, hitDamage);
          target.block -= blocked;
          target.hp = Math.max(0, target.hp - (hitDamage - blocked));
        }
        messages.push(`${target.name} recebeu o ataque.`);
      }
    } else {
      const target = this.targetFor(targetIndex, playerIndex);
      if (target) {
        const damage = Number(card.damage || 0) + forceValue;
        for (let hit = 0; hit < Number(card.hits || 1); hit += 1) {
          const hitDamage = damage + (hit === 0 ? rhythmDamage : 0);
          const blocked = Math.min(Number(target.block || 0), hitDamage);
          target.block = Number(target.block || 0) - blocked;
          target.hp = Math.max(0, Number(target.hp || 0) - (hitDamage - blocked));
        }
        messages.push(`${target.name} recebeu o ataque.`);
      }
    }
    if (card.block) {
      player.block += Number(card.block);
      messages.push(`${player.name} ganhou ${card.block} de Escudo.`);
    }
    if (card.heal) {
      const healed = Math.min(player.max_hp - player.hp, Number(card.heal));
      player.hp += healed;
      messages.push(`${player.name} curou ${healed} HP.`);
    }
    if (card.team_block && !this.pvp) {
      for (const ally of this.state.players) {
        if (ally === player || ally.hp <= 0) continue;
        ally.block += Number(card.team_block);
        messages.push(`${ally.name} recebeu ${card.team_block} de Escudo compartilhado.`);
      }
    } else if (card.team_block) {
      player.block += Number(card.team_block);
      messages.push(`${player.name} ganhou ${card.team_block} de Escudo.`);
    }
    if (card.team_heal && !this.pvp) {
      for (const ally of this.state.players) {
        if (ally === player || ally.hp <= 0) continue;
        const healed = Math.min(ally.max_hp - ally.hp, Number(card.team_heal));
        ally.hp += healed;
        if (healed) messages.push(`${ally.name} recuperou ${healed} HP.`);
      }
    } else if (card.team_heal) {
      const healed = Math.min(player.max_hp - player.hp, Number(card.team_heal));
      player.hp += healed;
      messages.push(`${player.name} recuperou ${healed} HP.`);
    }
    this.state.log.push(...messages);
    this.checkFinish();
    return result(true, messages, { card: cardId });
  }

  nextIndex(current) {
    const total = this.state.players.length;
    if (total <= 1) return 0;
    for (let offset = 1; offset <= total; offset += 1) {
      const candidate = (current + offset) % total;
      if (this.state.players[candidate].hp > 0 && this.state.players[candidate].connected !== false) return candidate;
    }
    return (current + 1) % total;
  }

  endTurn(playerIndex, force = false) {
    if (this.state.status !== "playing") return result(false, ["A sala ainda não iniciou."]);
    if (!force && playerIndex !== this.state.active_index) {
      return result(false, [`É a vez de ${this.active?.name || "ninguém"}.`]);
    }
    if (playerIndex < 0 || playerIndex >= this.state.players.length) {
      return result(false, ["Jogador inválido."]);
    }
    const messages = [];
    const currentPlayer = this.state.players[playerIndex];
    if (currentPlayer.hand.length) {
      currentPlayer.discard_pile.push(...currentPlayer.hand.splice(0));
    }
    if (!this.pvp) {
      for (const player of this.state.players) {
        if (player.hp > 0) player.block = 0;
      }
      for (const enemy of this.state.enemies) {
        if (Number(enemy.hp) <= 0) continue;
        const target = this.state.players.find((player) => player.hp > 0);
        if (!target) break;
        const damage = Number(enemy.damage || 5);
        const blocked = Math.min(target.block, damage);
        target.block -= blocked;
        target.hp = Math.max(0, target.hp - (damage - blocked));
        messages.push(`${enemy.name} atacou ${target.name} por ${damage - blocked}.`);
      }
    } else {
      messages.push("Turno passado sem dano de inimigos no modo PvP.");
    }
    const next = this.nextIndex(playerIndex);
    this.state.active_index = next;
    this.state.turn += 1;
    if (next >= 0 && next < this.state.players.length) {
      const nextPlayer = this.state.players[next];
      nextPlayer.energy = 3;
      nextPlayer.block = 0;
      nextPlayer.hand = [];
      this.drawCards(nextPlayer, 3);
      messages.push(`PRÓXIMO JOGADOR: ${nextPlayer.name}.`);
    }
    this.state.log.push(...messages);
    this.checkFinish();
    return result(true, messages);
  }

  usePotion(playerIndex, slot) {
    if (playerIndex < 0 || playerIndex >= this.state.players.length) {
      return result(false, ["Jogador inválido."]);
    }
    const player = this.state.players[playerIndex];
    if (slot < 0 || slot >= player.potions.length) return result(false, ["Poção inválida."]);
    player.potions.splice(slot, 1);
    const healed = Math.min(player.max_hp - player.hp, 20);
    player.hp += healed;
    const message = `${player.name} usou uma poção e curou ${healed} HP.`;
    this.state.log.push(message);
    return result(true, [message]);
  }

  checkFinish() {
    if (this.pvp) {
      const alive = this.state.players.filter((player) => player.hp > 0);
      if (alive.length <= 1) {
        this.state.status = "finished";
        this.state.log.push(`Vitória de ${alive[0]?.name || "ninguém"}!`);
        return;
      }
    }
    if (this.state.enemies.every((enemy) => Number(enemy.hp) <= 0)) {
      this.state.status = "draft";
      this.state.draft_options = MULTIPLAYER_DECK_IDS.slice(0, 3);
      this.state.drafted = {};
      this.state.log.push("Vitória! Escolham uma carta de recompensa.");
    }
    if (this.state.players.every((player) => player.hp <= 0)) {
      this.state.status = "finished";
      this.state.log.push("Derrota da equipe.");
    }
  }

  startDraft() {
    this.state.status = "draft";
    this.state.draft_options = MULTIPLAYER_DECK_IDS.slice(0, 3);
    this.state.drafted = {};
    return result(true, ["Escolha de recompensa iniciada."]);
  }

  draft(playerIndex, cardId) {
    if (this.state.status !== "draft") return result(false, ["Não há recompensa pendente."]);
    if (!this.state.draft_options.includes(cardId)) return result(false, ["Carta indisponível."]);
    if (playerIndex < 0 || playerIndex >= this.state.players.length) {
      return result(false, ["Jogador inválido."]);
    }
    const player = this.state.players[playerIndex];
    if (player.hp <= 0) return result(false, ["Jogador sem vida não pode escolher."]);
    if (this.state.drafted[player.name]) return result(false, ["Recompensa já escolhida."]);
    this.state.drafted[player.name] = cardId;
    player.deck.push(cardId);
    this.state.log.push(`${player.name} escolheu ${MULTIPLAYER_CARDS[cardId].name}.`);
    if (
      Object.keys(this.state.drafted).length >=
      this.state.players.filter((candidate) => candidate.hp > 0).length
    ) {
      this.state.floor += 1;
      this.state.status = "playing";
      this.startCombat();
    }
    return result(true, ["Recompensa registrada."]);
  }

  action(payload) {
    const type = payload?.type || payload?.action || "";
    if (type === "play_card" || type === "PLAY_CARD") {
      return this.playCard(
        Number(payload.player_index ?? this.state.active_index),
        Number(payload.hand_index ?? 0),
        payload.target_index ?? null,
        Boolean(payload.force),
        Number(payload.rhythm_bonus || 0),
      );
    }
    if (type === "end_turn" || type === "END_TURN") {
      return this.endTurn(
        Number(payload.player_index ?? this.state.active_index),
        Boolean(payload.force),
      );
    }
    if (type === "use_potion" || type === "USE_POTION") {
      return this.usePotion(
        Number(payload.player_index ?? this.state.active_index),
        Number(payload.slot ?? 0),
      );
    }
    if (type === "draft" || type === "CHOOSE_REWARD") {
      return this.draft(Number(payload.player_index ?? 0), String(payload.card_id || ""));
    }
    if (type === "join") {
      this.addPlayer(String(payload.name || "Jogador"), String(payload.class_id || "guerreiro"));
      return result(true, ["Jogador adicionado."]);
    }
    if (type === "ready") {
      return this.setReady(Number(payload.index ?? 0), Boolean(payload.ready));
    }
    if (type === "start") return this.startLobby();
    return result(false, ["Ação desconhecida."]);
  }
}

export function createLocalGame(names, classes, pvp = false, seed = randomSeed()) {
  return new MultiplayerGame({
    mode: "local",
    playerNames: names,
    playerClasses: classes,
    maxPlayers: Math.max(2, names.length),
    pvp,
    seed,
  });
}

export function loopbackTest() {
  const game = createLocalGame(["A", "B"], ["guerreiro", "mago"], false, 7);
  const first = game.playCard(0, 0, 0);
  const second = game.endTurn(0);
  const third = game.playCard(1, 0, 0);
  if (!first.ok || !second.ok || !third.ok) {
    throw new Error("Falha no teste de loopback multiplayer.");
  }
  return game;
}
