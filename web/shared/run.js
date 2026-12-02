import { CLASSES, START_WEAPONS } from "./data/classes.js";
import { CARDS, CLASS_POOLS, RARITY_WEIGHTS } from "./data/cards.js";
import { WEAPONS } from "./data/weapons.js";
import { POTIONS } from "./data/potions.js";
import { RELICS, RELIC_POOL } from "./data/relics.js";
import { ENEMIES, ACT_POOLS } from "./data/enemies.js";
import { EVENTS } from "./data/events.js";
import {
  MAX_ACT,
  ACT_THEMES,
  BOSS_LEGENDARY,
  TREASURE_OPTIONS,
} from "./data/acts.js";
import {
  Player,
  clone,
  createWeapon,
  makeCard,
  makeEnemy,
  randomWeaponDrop,
  upgradeWeapon,
  weaponPrice,
  weaponSalvage,
  weaponShort,
} from "./models.js";
import {
  applyEffect,
  applyEnemyIntent,
  tickStatusesEndEnemy,
  tickStatusesEndPlayer,
  tickStatusesStartPlayer,
} from "./effects.js";
import { generateActMap } from "./mapGen.js";
import { RNG, randomSeed } from "./rng.js";
import {
  awardMeta,
  defaultMeta,
  normalizeMeta,
  recordEndlessAct,
} from "./meta.js";

export { TREASURE_OPTIONS };

export function getClassId(player) {
  if (player?.class_id) return player.class_id;
  for (const [key, definition] of Object.entries(CLASSES)) {
    if (definition.name === player?.char_class) {
      player.class_id = key;
      return key;
    }
  }
  return "guerreiro";
}

export function equipWeapon(player, weapon) {
  const exists = player.weapons.some(
    (item) => item.id === weapon.id && item.upgrade_level === weapon.upgrade_level,
  );
  if (!exists) player.weapons.push(clone(weapon));
  player.equipped_weapon = clone(weapon);
  const cardId = String(weapon.bonuses?.bonus_card_id || "");
  if (cardId && CARDS[cardId] && !player.deck.some((card) => card.id === cardId)) {
    player.deck.push(makeCard(cardId));
  }
}

export function newPlayer(classId, meta = defaultMeta()) {
  const definition = CLASSES[classId] || CLASSES.guerreiro;
  const normalized = normalizeMeta(meta);
  const bonusHp = 5 * (normalized.upgrades.vida || 0);
  const deck = definition.start_deck.map((cardId) => makeCard(cardId));
  const player = new Player({
    name: definition.name,
    max_hp: definition.max_hp + bonusHp,
    hp: definition.max_hp + bonusHp,
    energy: definition.max_energy,
    max_energy: definition.max_energy,
    gold: definition.gold + 15 * (normalized.upgrades.ouro || 0),
    deck,
    relics: [definition.start_relic],
    char_class: definition.name,
    class_id: definition.id,
  });
  const weaponId = START_WEAPONS[definition.id];
  if (weaponId) {
    const weapon = createWeapon(weaponId);
    player.weapons.push(weapon);
    equipWeapon(player, weapon);
  }
  return player;
}

export function createRun(classId = "guerreiro", options = {}) {
  const seed = options.seed ?? randomSeed();
  const rng = new RNG(seed);
  const meta = normalizeMeta(options.meta || defaultMeta());
  const player = newPlayer(classId, meta);
  const act = Math.max(1, Math.trunc(Number(options.act) || 1));
  const layers = generateActMap(act, rng);
  if (act > MAX_ACT) recordEndlessAct(meta, act);
  return {
    player,
    act,
    rng_seed: seed,
    rng,
    layers,
    current_row: 0,
    current_col: null,
    floor: 0,
    pending_curse_vuln: 0,
    game_won: false,
    kills: 0,
    weapons_found: 0,
    potions_found: 0,
    endless: Boolean(options.endless) || act > MAX_ACT,
    pending_souls: 0,
    pending_spirits: 0,
    meta,
    current_event: null,
    combat_kind: null,
  };
}

export function createEndlessRun(options = {}) {
  return createRun(options.classId || "guerreiro", {
    ...options,
    act: MAX_ACT + 1,
    endless: true,
  });
}

export function enterEndlessMode(state) {
  state.endless = true;
  state.act = Math.max(state.act, MAX_ACT + 1);
  state.floor = 0;
  state.layers = generateActMap(state.act, state.rng);
  state.current_row = 0;
  state.current_col = null;
  recordEndlessAct(state.meta, state.act);
  return { ok: true, messages: [`Modo Infinito iniciado no Ato ${state.act}!`] };
}

export function actTheme(state) {
  return ACT_THEMES[state.act] || ACT_THEMES[MAX_ACT] || "";
}

export function serializeState(state) {
  const player = state.player;
  const layers = state.layers.map((layer) =>
    layer.map((node) => ({
      kind: node.kind,
      row: node.row,
      col: node.col,
      next: [...node.next_indices],
      done: node.done,
    })),
  );
  return {
    version: 2,
    act: state.act,
    rng_seed: state.rng_seed,
    rng_state: state.rng.getState(),
    current_row: state.current_row,
    current_col: state.current_col,
    floor: state.floor,
    pending_curse_vuln: state.pending_curse_vuln,
    game_won: state.game_won,
    kills: state.kills,
    weapons_found: state.weapons_found,
    potions_found: state.potions_found,
    endless: state.endless,
    pending_souls: state.pending_souls,
    pending_spirits: state.pending_spirits,
    class_id: getClassId(player),
    meta: clone(state.meta),
    player: {
      name: player.name,
      max_hp: player.max_hp,
      hp: player.hp,
      energy: player.energy,
      max_energy: player.max_energy,
      gold: player.gold,
      relics: [...player.relics],
      char_class: player.char_class,
      deck: player.deck.map((card) => ({ id: card.id, upgraded: Boolean(card.upgraded) })),
      weapons: clone(player.weapons),
      equipped_weapon: clone(player.equipped_weapon),
      potions: [...player.potions],
      statuses: clone(player.statuses),
      hand: clone(player.hand),
      draw_pile: clone(player.draw_pile),
      discard_pile: clone(player.discard_pile),
      exhaust_pile: clone(player.exhaust_pile),
    },
    layers,
  };
}

export function deserializeState(data) {
  const source = data && typeof data === "object" ? data : {};
  const playerData = source.player || {};
  const equipped = playerData.equipped_weapon ? clone(playerData.equipped_weapon) : null;
  const player = new Player({
    name: playerData.name || "Aventureiro",
    max_hp: Math.trunc(Number(playerData.max_hp) || 70),
    hp: Math.trunc(Number(playerData.hp) || 70),
    energy: Math.trunc(Number(playerData.energy ?? playerData.max_energy) || 3),
    max_energy: Math.trunc(Number(playerData.max_energy) || 3),
    gold: Math.trunc(Number(playerData.gold) || 50),
    relics: Array.isArray(playerData.relics) ? [...playerData.relics] : [],
    char_class: playerData.char_class || "Aventureiro",
    deck: (playerData.deck || [])
      .filter((card) => card && CARDS[card.id])
      .map((card) => makeCard(card.id, Boolean(card.upgraded))),
    equipped_weapon: equipped,
    weapons: Array.isArray(playerData.weapons) ? clone(playerData.weapons) : [],
    potions: (playerData.potions || []).filter((potion) => POTIONS[potion]),
    statuses: clone(playerData.statuses || {}),
    hand: clone(playerData.hand || []),
    draw_pile: clone(playerData.draw_pile || []),
    discard_pile: clone(playerData.discard_pile || []),
    exhaust_pile: clone(playerData.exhaust_pile || []),
  });
  player.class_id = source.class_id || getClassId(player);
  const layers = Array.isArray(source.layers) && source.layers.length
    ? source.layers.map((layer) =>
        layer.map((node) => ({
          kind: node.kind,
          row: Math.trunc(Number(node.row) || 0),
          col: Math.trunc(Number(node.col) || 0),
          next_indices: [...(node.next_indices || node.next || [])],
          done: Boolean(node.done),
        })),
      )
    : generateActMap(1, new RNG(source.rng_seed || 0));
  const rng = new RNG(source.rng_seed || 0);
  if (source.rng_state) rng.setState(source.rng_state);
  return {
    player,
    act: Math.trunc(Number(source.act) || 1),
    rng_seed: Math.trunc(Number(source.rng_seed) || 0),
    rng,
    layers,
    current_row: Math.trunc(Number(source.current_row) || 0),
    current_col: source.current_col ?? null,
    floor: Math.trunc(Number(source.floor) || 0),
    pending_curse_vuln: Math.trunc(Number(source.pending_curse_vuln) || 0),
    game_won: Boolean(source.game_won),
    kills: Math.trunc(Number(source.kills) || 0),
    weapons_found: Math.trunc(Number(source.weapons_found) || 0),
    potions_found: Math.trunc(Number(source.potions_found) || 0),
    endless: Boolean(source.endless) || Math.trunc(Number(source.act) || 1) > MAX_ACT,
    pending_souls: Math.trunc(Number(source.pending_souls) || 0),
    pending_spirits: Math.trunc(Number(source.pending_spirits) || 0),
    meta: normalizeMeta(source.meta),
    current_event: null,
    combat_kind: null,
  };
}

export function randomRelic(rng, owned) {
  const available = RELIC_POOL.filter((id) => !owned.includes(id));
  return available.length ? rng.choice(available) : null;
}

export function applyRelicOnPickup(state, relicId) {
  const player = state.player;
  if (player.relics.includes(relicId)) {
    return {
      ok: false,
      messages: [`Você já possui ${RELICS[relicId]?.name || relicId}.`],
    };
  }
  player.relics.push(relicId);
  const messages = [];
  if (relicId === "anel_vigor") {
    player.max_hp += 8;
    player.hp += 8;
    messages.push("Anel de Vigor: +8 HP máximo.");
  }
  messages.push(`Relíquia obtida: ${RELICS[relicId]?.name || relicId}.`);
  return { ok: true, messages };
}

export function rollEvent(state) {
  const rotation = state.floor % EVENTS.length;
  const pool = EVENTS.slice(rotation).concat(EVENTS.slice(0, rotation));
  return clone(state.rng.choice(pool));
}

export function resolveTreasure(state, choice) {
  const normalized = String(choice)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  if (["gold", "ouro"].includes(normalized)) {
    const gold = 60 + state.act * 10 + state.floor * 2;
    state.player.gold += gold;
    return { ok: true, messages: [`Você encontrou ${gold} de ouro!`], payload: { gold } };
  }
  if (["relic", "reliquia"].includes(normalized)) {
    const relicId = randomRelic(state.rng, state.player.relics);
    if (!relicId) return resolveTreasure(state, "ouro");
    const result = applyRelicOnPickup(state, relicId);
    result.messages.unshift("Você encontrou uma relíquia!");
    return result;
  }
  if (["weapon", "arma"].includes(normalized)) {
    const weapon = rollWeaponDrop(state);
    if (!weapon) return resolveTreasure(state, "ouro");
    return grantWeapon(state, weapon, true);
  }
  if (["potion", "pocao"].includes(normalized)) {
    const potion = rollPotionDrop(state) || "pocao_cura";
    return grantPotion(state, potion);
  }
  return { ok: true, messages: ["Você fecha o cofre e segue viagem."] };
}

export function resolveEvent(state, option) {
  const player = state.player;
  const rng = state.rng;
  const effect = option?.effect;
  const messages = [];
  let sacrificed = 0;
  const haveGold = (amount) => {
    if (player.gold < amount) {
      messages.push("Ouro insuficiente. Nada acontece.");
      return false;
    }
    return true;
  };

  if (effect === "none") {
    messages.push("Você segue seu caminho.");
  } else if (effect === "heal_pct") {
    const healed = player.heal(Math.max(1, Math.floor((player.max_hp * Number(option.value)) / 100)));
    messages.push(`Você curou ${healed} de HP.`);
  } else if (effect === "heal_flat") {
    const healed = player.heal(Number(option.value));
    messages.push(`Você curou ${healed} de HP.`);
  } else if (effect === "sac_gold_maxhp") {
    const gold = Number(option.gold || 0);
    if (haveGold(gold)) {
      player.gold -= gold;
      const value = Number(option.value);
      player.max_hp += value;
      player.hp += value;
      messages.push(`Você ganhou ${value} de HP máximo.`);
    }
  } else if (effect === "blood_relic") {
    sacrificed = player.loseHp(Number(option.value));
    const relicId = randomRelic(rng, player.relics);
    if (relicId) {
      messages.push(`Você perdeu ${sacrificed} HP e recebeu: ${RELICS[relicId].name}.`);
      messages.push(...applyRelicOnPickup(state, relicId).messages);
    } else {
      player.gold += 50;
      messages.push(`Você perdeu ${sacrificed} HP e recebeu 50 ouro.`);
    }
  } else if (effect === "loot_curse") {
    const gold = Number(option.gold || 0);
    player.gold += gold;
    state.pending_curse_vuln += 2;
    messages.push(`Você ganhou ${gold} ouro. Próximo combate: 2 Vulnerável.`);
  } else if (effect === "buy_heal") {
    const gold = Number(option.gold || 0);
    if (haveGold(gold)) {
      player.gold -= gold;
      const healed = player.heal(Number(option.value));
      messages.push(`Você curou ${healed} de HP.`);
    }
  } else if (effect === "buy_rare_card") {
    const gold = Number(option.gold || 0);
    if (haveGold(gold)) {
      player.gold -= gold;
      const classId = getClassId(player);
      let rares = (CLASS_POOLS[classId] || Object.keys(CARDS)).filter(
        (id) => CARDS[id].rarity === "rara",
      );
      if (!rares.length) rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === "rara");
      const card = makeCard(rng.choice(rares));
      player.deck.push(card);
      messages.push(`Você recebeu a carta rara ${card.name}.`);
    }
  } else if (effect === "help_goblin") {
    player.gold += Number(option.value);
    messages.push(`O goblin agradece e lhe dá ${option.value} ouro.`);
  } else if (effect === "gain_gold") {
    player.gold += Number(option.value);
    messages.push(`Você ganhou ${option.value} ouro.`);
  } else if (effect === "upgrade_random") {
    const indices = player.deck
      .map((card, index) => (!card.upgraded ? index : -1))
      .filter((index) => index >= 0);
    if (indices.length) {
      const index = rng.choice(indices);
      const old = player.deck[index];
      player.deck[index] = makeCard(old.id, true);
      messages.push(`A carta ${old.name} foi aprimorada.`);
    } else {
      player.gold += 20;
      messages.push("Nenhuma carta para aprimorar. Você recebe 20 ouro.");
    }
  } else if (effect === "trap_risk") {
    if (rng.random() < 0.5) {
      messages.push("Você atravessa em segurança.");
    } else {
      sacrificed = player.loseHp(Number(option.value));
      messages.push(`Uma armadilha dispara! Você perde ${sacrificed} HP.`);
    }
  } else if (effect === "disarm") {
    const gold = Number(option.gold || 0);
    player.gold += gold;
    sacrificed = player.loseHp(Number(option.hp || 0));
    messages.push(`Você ganha ${gold} ouro, mas perde ${sacrificed} HP.`);
  } else if (effect === "gain_maxhp") {
    const value = Number(option.value);
    player.max_hp += value;
    player.hp += value;
    messages.push(`HP máximo aumentado em ${value}.`);
  } else if (effect === "spirit_both") {
    sacrificed = player.loseHp(Number(option.hp || 0));
    const maxHp = Number(option.maxhp || 0);
    const gold = Number(option.gold || 0);
    player.max_hp += maxHp;
    player.hp += maxHp;
    player.gold += gold;
    messages.push(`Bênção dupla: +${maxHp} HP máx e +${gold} ouro. Você perdeu ${sacrificed} HP.`);
  } else if (effect === "gamble") {
    const cost = Number(option.cost || 0);
    if (haveGold(cost)) {
      player.gold -= cost;
      if (rng.int(1, 100) <= Number(option.chance || 50)) {
        const win = Number(option.win || 0);
        player.gold += win;
        messages.push(`Você venceu a aposta e ganhou ${win} ouro!`);
      } else {
        messages.push("Você perdeu a aposta.");
      }
    }
  } else if (effect === "pending_souls") {
    const value = Number(option.value || 0);
    state.pending_souls += value;
    messages.push(`Você guardou ${value} Almas para o próximo combate.`);
  } else if (effect === "pending_spirits") {
    const value = Number(option.value || 0);
    state.pending_spirits += value;
    messages.push(`Você guardou ${value} Espíritos para o próximo combate.`);
  } else if (effect === "gain_essence") {
    const value = Number(option.value || 0);
    state.meta.essence += value;
    messages.push(`Você ganhou ${value} de essência.`);
  } else if (effect === "blood_rare_card") {
    sacrificed = player.loseHp(Number(option.hp || 0));
    const classId = getClassId(player);
    let rares = (CLASS_POOLS[classId] || Object.keys(CARDS)).filter(
      (id) => CARDS[id].rarity === "rara",
    );
    if (!rares.length) rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === "rara");
    const card = makeCard(rng.choice(rares));
    player.deck.push(card);
    messages.push(`Você perdeu ${sacrificed} HP e recebeu a carta rara ${card.name}.`);
  } else if (effect === "buy_weapon") {
    const gold = Number(option.gold || 0);
    if (haveGold(gold)) {
      player.gold -= gold;
      const weapon = rollWeaponDrop(state);
      if (weapon) {
        messages.push(...grantWeapon(state, weapon, true).messages);
      } else {
        player.gold += gold;
        messages.push("Nenhuma arma disponível. Seu ouro foi devolvido.");
      }
    }
  } else if (effect === "gold_for_pending_souls") {
    const gold = Number(option.gold || 0);
    if (haveGold(gold)) {
      player.gold -= gold;
      const value = Number(option.value || 0);
      state.pending_souls += value;
      messages.push(`Você trocou ${gold} ouro por ${value} Almas.`);
    }
  } else if (effect === "gain_gold_hp") {
    const gold = Number(option.gold || 0);
    sacrificed = player.loseHp(Number(option.hp || 0));
    player.gold += gold;
    messages.push(`Você ganhou ${gold} ouro, mas perdeu ${sacrificed} HP.`);
  } else if (effect === "maxhp_hp") {
    sacrificed = player.loseHp(Number(option.hp || 0));
    const value = Number(option.maxhp || 0);
    player.max_hp += value;
    player.hp += value;
    messages.push(`Você perdeu ${sacrificed} HP e ganhou ${value} de HP máximo.`);
  } else if (effect === "gold_risk") {
    if (rng.random() < 0.5) {
      const gold = Number(option.gold || 0);
      player.gold += gold;
      messages.push(`A sorte sorriu: +${gold} ouro!`);
    } else {
      sacrificed = player.loseHp(Number(option.hp || 0));
      messages.push(`A sorte virou: você perdeu ${sacrificed} HP.`);
    }
  } else {
    messages.push("Nada acontece.");
  }

  return {
    ok: player.alive,
    messages,
    payload: { sacrificed },
    outcome: player.alive ? "continue" : "dead",
  };
}

export function cardPrice(card) {
  let base = { comum: 45, incomum: 70, rara: 110 }[card.rarity] || 60;
  if (card.upgraded) base += 30;
  return base;
}

function rewardChoices(classId, rng, count = 3) {
  const poolIds = [...new Set(CLASS_POOLS[classId] || Object.keys(CARDS))];
  const weighted = poolIds.map((id) => [id, RARITY_WEIGHTS[CARDS[id].rarity] || 10]);
  const total = weighted.reduce((sum, [, weight]) => sum + weight, 0);
  const chosen = new Set();
  const choices = [];
  let attempts = 0;
  while (choices.length < count && attempts < 200) {
    attempts += 1;
    let roll = rng.uniform(0, total);
    let pick = weighted[0][0];
    for (const [id, weight] of weighted) {
      roll -= weight;
      if (roll <= 0) {
        pick = id;
        break;
      }
    }
    if (chosen.has(pick)) continue;
    chosen.add(pick);
    choices.push(makeCard(pick));
  }
  return choices;
}

export function buildShop(state) {
  const player = state.player;
  const rng = state.rng;
  const classId = getClassId(player);
  const discount = player.relics.includes("bolsa_mercador") ? 0.8 : 1;
  const cards = rewardChoices(classId, rng, 5);
  const prices = cards.map((card) => Math.max(10, Math.trunc(cardPrice(card) * discount)));
  const relic = randomRelic(rng, player.relics);
  const weapon = rollWeaponDrop(state, "comum") || rollWeaponDrop(state);
  const potion = rng.choice(Object.keys(POTIONS));
  return {
    cards,
    prices,
    relic,
    relic_price: relic ? Math.trunc(150 * discount) : 0,
    weapon,
    weapon_price: Math.trunc((weapon ? weaponPrice(weapon) : 100) * discount),
    potion,
    potion_price: Math.trunc((potion ? POTIONS[potion].price : 50) * discount),
    remove_price: Math.trunc(75 * discount),
    heal_price: 35,
    heal_amount: Math.trunc(player.max_hp * 0.25),
  };
}

export function buyShopCard(state, offer, index) {
  const player = state.player;
  const card = index >= 0 && index < offer.cards.length ? offer.cards[index] : null;
  const price = index >= 0 && index < offer.prices.length ? offer.prices[index] : 0;
  if (!card) return { ok: false, messages: ["Item já vendido."] };
  if (player.gold < price) return { ok: false, messages: ["Ouro insuficiente."] };
  player.gold -= price;
  player.deck.push(clone(card));
  offer.cards[index] = null;
  return { ok: true, messages: [`Você comprou ${card.name}.`] };
}

export function buyShopRelic(state, offer) {
  const player = state.player;
  if (!offer.relic) return { ok: false, messages: ["Relíquia esgotada."] };
  if (player.gold < offer.relic_price) return { ok: false, messages: ["Ouro insuficiente."] };
  player.gold -= offer.relic_price;
  const relicId = offer.relic;
  offer.relic = null;
  const resolution = applyRelicOnPickup(state, relicId);
  resolution.messages.unshift(`Você adquiriu ${RELICS[relicId].name}.`);
  return resolution;
}

export function buyShopWeapon(state, offer) {
  const player = state.player;
  if (!offer.weapon) return { ok: false, messages: ["Arma esgotada."] };
  if (player.gold < offer.weapon_price) return { ok: false, messages: ["Ouro insuficiente."] };
  player.gold -= offer.weapon_price;
  const weapon = offer.weapon;
  offer.weapon = null;
  return grantWeapon(state, weapon, false);
}

export function buyShopPotion(state, offer) {
  const player = state.player;
  if (!offer.potion) return { ok: false, messages: ["Poção esgotada."] };
  if (player.gold < offer.potion_price) return { ok: false, messages: ["Ouro insuficiente."] };
  if (player.potions.length >= 3) return { ok: false, messages: ["Você já tem 3 poções."] };
  player.gold -= offer.potion_price;
  const potionId = offer.potion;
  offer.potion = null;
  return grantPotion(state, potionId);
}

export function shopRemove(state, offer, index) {
  const player = state.player;
  if (player.gold < offer.remove_price) return { ok: false, messages: ["Ouro insuficiente."] };
  if (index < 0 || index >= player.deck.length) return { ok: false, messages: ["Carta inválida."] };
  const removed = player.deck.splice(index, 1)[0];
  player.gold -= offer.remove_price;
  return { ok: true, messages: [`Carta removida: ${removed.name}.`] };
}

export function shopHeal(state, offer) {
  const player = state.player;
  if (player.gold < offer.heal_price) return { ok: false, messages: ["Ouro insuficiente."] };
  if (player.hp >= player.max_hp) return { ok: false, messages: ["HP já está cheio."] };
  player.gold -= offer.heal_price;
  const healed = player.heal(offer.heal_amount);
  return { ok: true, messages: [`Você curou ${healed} HP.`] };
}

export function restHeal(state) {
  const player = state.player;
  const healed = player.heal(Math.max(1, Math.trunc(player.max_hp * 0.3)));
  return { ok: true, messages: [`Você descansou e curou ${healed} de HP.`] };
}

export function upgradeCard(state, index = null) {
  const player = state.player;
  const indices = player.deck
    .map((card, position) => (!card.upgraded ? position : -1))
    .filter((position) => position >= 0);
  if (!indices.length) {
    return { ok: false, messages: ["Nenhuma carta disponível para aprimorar."] };
  }
  let targetIndex = index;
  if (targetIndex === null || !indices.includes(targetIndex)) {
    targetIndex = state.rng.choice(indices);
  }
  const old = player.deck[targetIndex];
  player.deck[targetIndex] = makeCard(old.id, true);
  return { ok: true, messages: [`${old.name} foi aprimorada.`] };
}

export function rollRewardChoices(state, kind = "normal") {
  const classId = getClassId(state.player);
  const choices = rewardChoices(classId, state.rng, 3);
  if (kind === "boss" && choices.length) {
    const rares = (CLASS_POOLS[classId] || Object.keys(CARDS)).filter(
      (id) => CARDS[id].rarity === "rara",
    );
    if (rares.length) choices[0] = makeCard(state.rng.choice(rares));
  }
  return choices;
}

export function takeReward(state, card) {
  if (!card) return { ok: true, messages: ["Você segue sem pegar carta."] };
  state.player.deck.push(card);
  return { ok: true, messages: [`Você adicionou ${card.name} ao seu baralho.`] };
}

export function eliteRelic(state) {
  const relicId = randomRelic(state.rng, state.player.relics);
  if (!relicId) return { ok: false, messages: ["Não há relíquias novas disponíveis."] };
  const resolution = applyRelicOnPickup(state, relicId);
  resolution.messages.unshift("Relíquia de elite!");
  return resolution;
}

export function advanceAct(state) {
  state.act += 1;
  if (state.act > MAX_ACT) {
    state.endless = true;
    recordEndlessAct(state.meta, state.act);
  }
  state.floor = 0;
  state.layers = generateActMap(state.act, state.rng);
  state.current_row = 0;
  state.current_col = null;
  const player = state.player;
  const healed = player.heal(Math.max(5, Math.trunc(player.max_hp * 0.2)));
  const messages = [`Você avança para o Ato ${state.act} e recupera ${healed} HP.`];
  if (state.endless) messages.push("Modo Infinito ativo: os ciclos continuam além do Ato 5.");
  if (player.relics.includes("coracao_ferro")) {
    player.max_hp += 10;
    player.hp = Math.min(player.max_hp, player.hp + 10);
    messages.push("Coração de Ferro: +10 HP máximo.");
  }
  return { ok: true, messages };
}

export function finishRun(state, outcome) {
  if (outcome === "won") state.game_won = true;
  if (outcome === "dead") state.player.hp = 0;
  if (state.endless || state.act > MAX_ACT) recordEndlessAct(state.meta, state.act);
  awardMeta(state.meta, outcome, state.kills, state.weapons_found);
  const summary = {
    outcome,
    classe: state.player.char_class,
    ato: state.act,
    hp: state.player.hp,
    max_hp: state.player.max_hp,
    ouro: state.player.gold,
    cartas: state.player.deck.length,
    reliquias: state.player.relics.length,
    essencia: state.meta.essence,
    melhor_ato_infinito: state.meta.best_endless_act,
  };
  return { ok: true, messages: [`Corrida encerrada: ${outcome}.`], payload: summary, outcome };
}

export function applyRelicsStartCombatForState(player, enemies, rng, log) {
  const relics = new Set(player.relics);
  if (relics.has("amuleto_forca")) {
    player.addStatus("forca", 1);
    log.push("Relíquia: Amuleto da Força -> +1 Força.");
  }
  if (relics.has("cajado_arcano")) {
    const drawn = player.draw(1, rng);
    log.push(`Relíquia: Cajado Arcano -> comprou ${drawn.length} carta extra.`);
  }
  if (relics.has("adaga_envenenada")) {
    for (const enemy of enemies) enemy.addStatus("veneno", 3);
    log.push("Relíquia: Adaga Envenenada -> 3 Veneno em todos.");
  }
  if (relics.has("escudo_antigo")) {
    player.gainBlock(6);
    log.push("Relíquia: Escudo Antigo -> +6 Escudo.");
  }
  if (relics.has("botas_agilidade")) {
    const drawn = player.draw(1, rng);
    log.push(`Relíquia: Botas da Agilidade -> comprou ${drawn.length} carta.`);
  }
  if (relics.has("capa_sombras")) {
    player.energy += 1;
    log.push("Relíquia: Capa das Sombras -> +1 Energia.");
  }
  if (relics.has("espinhos_malditos")) {
    player.addStatus("espinhos", 2);
    log.push("Relíquia: Espinhos Malditos -> +2 Espinhos.");
  }
  if (relics.has("tomo_poder")) {
    player.addStatus("forca", 2);
    log.push("Relíquia: Tomo do Poder -> +2 Força.");
  }
  if (relics.has("reliquia_dragao")) {
    player.addStatus("forca", 2);
    log.push("Relíquia: Relíquia do Dragão -> +2 Força.");
  }
  if (relics.has("coroa_das_almas")) {
    player.addStatus("almas", 2);
    log.push("Relíquia: Coroa das Almas -> +2 Almas.");
  }
  if (relics.has("totem_dos_espiritos")) {
    player.addStatus("espiritos", 1);
    log.push("Relíquia: Totem dos Espíritos -> +1 Espírito.");
  }
  if (relics.has("cristal_de_invocacao")) {
    player.addStatus("espiritos", 2);
    log.push("Relíquia: Cristal de Invocação -> +2 Espíritos.");
  }
  const weapon = player.equipped_weapon;
  if (!weapon) return;
  const attack = Number(weapon.bonuses?.attack_bonus || 0);
  const block = Number(weapon.bonuses?.block_bonus || 0);
  const energy = Number(weapon.bonuses?.start_energy || 0);
  const poison = Number(weapon.bonuses?.poison_on_first_hit || 0);
  const souls = Number(weapon.bonuses?.souls_on_start || 0);
  const spirits = Number(weapon.bonuses?.spirits_on_start || 0);
  if (attack) {
    player.addStatus("forca", attack);
    log.push(`Arma: ${weapon.name} -> +${attack} Força.`);
  }
  if (block) {
    player.gainBlock(block);
    log.push(`Arma: ${weapon.name} -> +${block} Escudo.`);
  }
  if (energy) {
    player.energy += energy;
    log.push(`Arma: ${weapon.name} -> +${energy} Energia.`);
  }
  if (poison) {
    player.setStatus("veneno_primeiro_ataque", 1);
    log.push(`Arma: ${weapon.name} -> veneno no primeiro ataque.`);
  }
  if (souls) {
    player.addStatus("almas", souls);
    log.push(`Arma: ${weapon.name} -> +${souls} Almas.`);
  }
  if (spirits) {
    player.addStatus("espiritos", spirits);
    log.push(`Arma: ${weapon.name} -> +${spirits} Espíritos.`);
  }
}

export function spawnEncounter(act, kind, rng, floor = 0) {
  const pool = ACT_POOLS[act] || (act >= MAX_ACT ? ACT_POOLS[MAX_ACT] : ACT_POOLS[1]);
  const hpScale = 1 + (act - 1) * 0.12 + floor * 0.03;
  if (kind === "boss") {
    const enemyId = rng.choice(pool.boss);
    return [makeEnemy(ENEMIES[enemyId], rng, hpScale)];
  }
  if (kind === "elite") {
    const enemyId = rng.choice(pool.elite);
    return [makeEnemy(ENEMIES[enemyId], rng, hpScale)];
  }
  let count;
  if (act === 1) count = rng.random() < 0.7 ? 1 : 2;
  else if (act === 2) count = rng.random() < 0.45 ? 1 : 2;
  else count = rng.random() < 0.35 ? 1 : 2;
  const picks = rng.sample(pool.normal, Math.min(count, pool.normal.length));
  return picks.map((enemyId) => makeEnemy(ENEMIES[enemyId], rng, hpScale));
}

export function beginCombat(state, kind) {
  const player = state.player;
  const rng = state.rng;
  const enemies = spawnEncounter(state.act, kind, rng, state.floor);
  player.resetForCombat(rng);
  if (state.pending_curse_vuln > 0) {
    player.addStatus("vulneravel", state.pending_curse_vuln);
    state.pending_curse_vuln = 0;
  }
  if (state.pending_souls > 0) {
    player.addStatus("almas", state.pending_souls);
    state.pending_souls = 0;
  }
  if (state.pending_spirits > 0) {
    player.addStatus("espiritos", state.pending_spirits);
    state.pending_spirits = 0;
  }
  for (const enemy of enemies) enemy.chooseIntent(rng);
  player.draw(player.draw_per_turn, rng);
  const log = [];
  applyRelicsStartCombatForState(player, enemies, rng, log);
  state.combat_kind = kind;
  return { ok: true, enemies, log, kind };
}

export function resolveCardPlay(state, setup, handIndex, target, rhythmBonus = 0) {
  const player = state.player;
  if (handIndex < 0 || handIndex >= player.hand.length) {
    return { ok: false, messages: ["Carta inválida."] };
  }
  const card = player.hand[handIndex];
  if (!(card.cost <= player.energy)) return { ok: false, messages: ["Energia insuficiente."] };
  player.energy -= card.cost;
  player.hand.splice(handIndex, 1);
  const log = [`Você jogou ${card.name}${card.upgraded ? "+" : ""}.`];
  if (rhythmBonus > 0) log.push("Ritmo perfeito: +2 de dano no primeiro golpe!");
  player.rhythm_damage_bonus = rhythmBonus > 0 ? 2 : 0;
  try {
    for (const effect of card.effects || []) {
      applyEffect(effect, player, setup.enemies, target, state.rng, log);
    }
  } finally {
    delete player.rhythm_damage_bonus;
  }
  if (card.exhaust || card.ctype === "poder") player.exhaust_pile.push(card);
  else player.discard_pile.push(card);
  setup.log.push(...log);
  return { ok: true, messages: log, payload: { card } };
}

export function endPlayerTurnPre(state, setup) {
  const player = state.player;
  const log = [];
  tickStatusesEndPlayer(player, setup.enemies, log, state.rng);
  player.endTurn();
  setup.log.push(...log);
  return { ok: player.alive, messages: log };
}

export function runEnemyPhase(state, setup) {
  const player = state.player;
  const rng = state.rng;
  const log = [];
  for (const enemy of [...setup.enemies]) {
    if (!enemy.alive) continue;
    tickStatusesEndEnemy(enemy, log);
    applyEnemyIntent(enemy, player, rng, log);
    if (!player.alive) break;
    enemy.chooseIntent(rng);
  }
  if (player.alive) tickStatusesStartPlayer(player, log);
  if (player.alive && player.relics.includes("ampulheta")) {
    const healed = player.heal(3);
    if (healed) log.push(`Relíquia: Ampulheta curou ${healed} HP.`);
  }
  if (player.alive) {
    player.startTurn(rng);
    const spirits = player.getStatus("espiritos");
    if (spirits > 0) {
      player.gainBlock(spirits);
      log.push(`Espíritos protegem você: +${spirits} Escudo.`);
    }
    const focus = player.getStatus("foco");
    if (focus > 0) {
      player.energy += focus;
      log.push(`Foco: +${focus} Energia.`);
    }
  }
  setup.log.push(...log);
  return { ok: player.alive, messages: log };
}

export function rollWeaponDrop(state, rarity = null) {
  const rng = state.rng;
  if (rarity !== null) {
    const pool = Object.values(WEAPONS).filter(
      (weapon) =>
        weapon.rarity === rarity &&
        weapon.min_act <= state.act &&
        (state.meta.unlocked_legendary || weapon.rarity !== "lendaria"),
    );
    return pool.length ? clone(rng.choice(pool)) : null;
  }
  return rollWeaponForNode(state, "normal");
}

export function rollWeaponForNode(state, kind) {
  let chance = { normal: 0.25, elite: 0.65, boss: 1 }[kind] ?? 0.25;
  chance += 0.1 * (state.meta.upgrades.drop || 0);
  if (state.rng.random() > chance) return null;
  const pool = Object.values(WEAPONS).filter(
    (weapon) =>
      weapon.min_act <= state.act &&
      (state.meta.unlocked_legendary || weapon.rarity !== "lendaria"),
  );
  if (!pool.length) return null;
  const weights = { comum: 25, incomum: 40, rara: 25, lendaria: 10 };
  return clone(
    state.rng.choices(pool, pool.map((weapon) => weights[weapon.rarity] || 0), 1)[0],
  );
}

export function grantWeapon(state, weapon, equip = false) {
  state.player.weapons.push(clone(weapon));
  state.weapons_found += 1;
  state.meta.weapons_found += 1;
  if (equip) equipWeapon(state.player, weapon);
  return {
    ok: true,
    messages: [`Arma obtida: ${weaponShort(weapon)}.`],
    payload: { weapon },
  };
}

export function grantPotion(state, potionId) {
  const player = state.player;
  if (!POTIONS[potionId]) return { ok: false, messages: ["Poção desconhecida."] };
  if (player.potions.length >= 3) return { ok: false, messages: ["Mochila de poções cheia."] };
  player.potions.push(potionId);
  state.potions_found += 1;
  return { ok: true, messages: [`Poção obtida: ${POTIONS[potionId].name}.`] };
}

export function rollPotionDrop(state) {
  const chance = 0.2 + 0.05 * (state.meta.upgrades.drop || 0);
  if (state.rng.random() > chance) return null;
  return state.rng.choice(Object.keys(POTIONS));
}

export function weaponUpgradeCost(weapon) {
  return 40 + 40 * Number(weapon.upgrade_level || 0);
}

export function resolveWeaponChoice(state, weapon, action) {
  const player = state.player;
  if (action === "equipar") return grantWeapon(state, weapon, true);
  if (action === "desmontar") {
    const value = weaponSalvage(weapon);
    player.gold += value;
    state.weapons_found += 1;
    state.meta.weapons_found += 1;
    return { ok: true, messages: [`Arma desmontada por ${value} de ouro.`] };
  }
  if (action === "aprimorar") {
    if (Number(weapon.upgrade_level || 0) >= 3) {
      return { ok: false, messages: ["Esta arma já está no nível máximo."] };
    }
    const cost = weaponUpgradeCost(weapon);
    if (player.gold < cost) {
      return { ok: false, messages: [`Ouro insuficiente. Custo: ${cost}.`] };
    }
    player.gold -= cost;
    return grantWeapon(state, upgradeWeapon(weapon), true);
  }
  return grantWeapon(state, weapon, false);
}

export function usePotion(state, slot, setup = null) {
  const player = state.player;
  if (slot < 0 || slot >= player.potions.length) {
    return { ok: false, messages: ["Slot de poção inválido."] };
  }
  const potionId = player.potions.splice(slot, 1)[0];
  const potion = POTIONS[potionId];
  const effect = potion.effect;
  const value = Number(potion.value);
  const log = [];
  if (effect === "heal") {
    log.push(`Você curou ${player.heal(value)} de HP.`);
  } else if (effect === "forca") {
    player.addStatus("forca", value);
    log.push(`Você ganhou ${value} de Força.`);
  } else if (effect === "energia") {
    player.energy += value;
    log.push(`Você ganhou ${value} de Energia.`);
  } else if (effect === "escudo") {
    player.gainBlock(value);
    log.push(`Você ganhou ${value} de Escudo.`);
  } else if (effect === "veneno" && setup) {
    for (const enemy of setup.enemies) {
      if (enemy.alive) enemy.addStatus("veneno", value);
    }
    log.push(`Você aplicou ${value} de Veneno em todos os inimigos.`);
  } else {
    log.push("A poção não teve efeito.");
  }
  log.unshift(`Você usou ${potion.name}.`);
  if (setup) setup.log.push(...log);
  return { ok: true, messages: log, payload: { potion: potionId } };
}

export function finishCombat(state, setup, kind) {
  const player = state.player;
  const victory = player.alive && !setup.enemies.some((enemy) => enemy.alive);
  if (!victory) {
    return { ok: false, messages: ["Derrota em combate."], payload: { victory: false }, outcome: "dead" };
  }
  let gold = setup.enemies.reduce((sum, enemy) => sum + enemy.gold_reward, 0);
  if (player.relics.includes("moeda_sorte")) gold = Math.trunc(gold * 1.25);
  player.gold += gold;
  if (player.relics.includes("pedra_vital")) {
    const healed = player.heal(6);
    setup.log.push(`Relíquia: Pedra Vital curou ${healed} HP.`);
  }
  state.kills += setup.enemies.length;
  let weapon = rollWeaponForNode(state, kind);
  if (kind === "boss") {
    for (const enemy of setup.enemies) {
      const legendaryId = BOSS_LEGENDARY[enemy.id];
      if (!legendaryId) continue;
      if (player.weapons.some((item) => item.id === legendaryId)) continue;
      weapon = createWeapon(legendaryId);
      state.meta.unlocked_legendary = true;
      break;
    }
  }
  const potion = rollPotionDrop(state);
  const messages = [`Vitória! Você ganhou ${gold} de ouro.`];
  if (weapon?.rarity === "lendaria") messages.push(`Arma lendária do chefe: ${weapon.name}!`);
  if (potion && player.potions.length < 3) messages.push(...grantPotion(state, potion).messages);
  return {
    ok: true,
    messages,
    payload: { victory: true, gold, weapon, potion },
  };
}

export function bossVictory(state) {
  if (state.act < MAX_ACT) return advanceAct(state);
  return {
    ok: true,
    messages: [
      "Você derrotou a Deusa da Morte e concluiu a campanha de 5 atos!",
      "Deseja encerrar a jornada ou continuar no Modo Infinito?",
    ],
    payload: { endless_offer: true },
    outcome: "endless_offer",
  };
}

export function helpLines() {
  return [
    "Escolha uma classe: Guerreiro, Mago, Ladino, Guardião, Necromante ou Invocador.",
    "Necromante acumula Almas; Invocador convoca Espíritos que atacam e protegem.",
    "Avance pelo mapa em 5 atos: Combate, Elite, Evento, Descanso, Loja, Tesouro (T) e Chefe.",
    "Todos os chefes têm Fase 2; o Ato 5 termina na Deusa da Morte.",
    "Em combate, jogue cartas usando Energia. Use poções com até 3 slots.",
    "Armas podem ser equipadas, aprimoradas até +3 ou desmontadas por ouro.",
    "Vencer combates dá ouro, cartas, armas e às vezes poções.",
    "Ao vencer o Ato 5, escolha encerrar a jornada ou seguir ao Modo Infinito (Ato 6+).",
    "Multijogador local ou em LAN aceita de 2 a 4 jogadores, com turnos co-op ou PvP.",
  ];
}
