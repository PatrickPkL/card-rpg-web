import { CLASSES } from "../../shared/data/classes.js";
import { RELICS } from "../../shared/data/relics.js";
import { POTIONS, STATUS_NAMES } from "../../shared/data/potions.js";
import { ACT_THEMES, MAX_ACT, TREASURE_OPTIONS } from "../../shared/data/acts.js";
import { ACT_POOLS, ENEMIES } from "../../shared/data/enemies.js";
import {
  NAMES,
  SYMBOLS,
  describeNode,
  reachableColumns,
} from "../../shared/mapGen.js";
import * as engine from "../../shared/run.js";
import { statusText, weaponShort, Enemy } from "../../shared/models.js";
import { clearSave, loadGame, loadMeta, saveGame, saveMeta } from "./storage.js";
import {
  button,
  cardView,
  chip,
  clear,
  emptyState,
  enemyView,
  h,
  logView,
  meter,
  modal,
  normalizeKey,
  panel,
  portraitKind,
  portraitMarkup,
  statLine,
  toast,
  playUiSound,
} from "./ui.js";

function classLabel(classId) {
  return CLASSES[classId]?.name || classId;
}

function bossLabel(act) {
  const ids = ACT_POOLS[String(act)]?.boss || [];
  const names = ids.map((id) => ENEMIES[id]?.name || id);
  return names.length ? names.join(" / ") : "—";
}

function classEmblem(classId, name) {
  const normalized = normalizeKey(classId || name || "heroi");
  const glyphs = {
    guerreiro: "G",
    mago: "M",
    ladino: "L",
    guardiao: "D",
    necromante: "N",
    invocador: "I",
  };
  return glyphs[normalized] || String(name || "?").slice(0, 1);
}

function statusTags(statuses, limit = 8) {
  return Object.entries(statuses || {})
    .filter(([, value]) => Number(value))
    .slice(0, limit)
    .map(([key, value]) =>
      h(
        "span",
        { class: `status-tag status-${normalizeKey(key)}` },
        h("strong", {}, STATUS_NAMES[key] || key),
        h("span", {}, Math.trunc(Number(value))),
      ),
    );
}

export class SoloGame {
  constructor(root, options = {}) {
    this.root = root;
    this.onExit = options.onExit || (() => {});
    this.run = null;
    this.setup = null;
    this.shop = null;
    this.screen = "map";
    this.messages = [];
    this.rewardChoices = [];
    this.pendingWeapon = null;
    this.pendingKind = null;
    this.selectedTarget = 0;
    this.restUsed = false;
    this.notice = null;
    this.summary = null;
    this.muted = localStorage.getItem("arcane-muted") === "on";
    document.body.classList.toggle("muted-ui", this.muted);
    this.rhythmEnabled = localStorage.getItem("arcane-rhythm") !== "off";
    this.pendingRhythm = null;
    this.rhythmTimeout = null;
    this.rhythmInterval = null;
    this.undoSnapshot = null;
    this.keyHandler = (event) => this.handleKey(event);
  }

  handleKey(event) {
    if (this.screen !== "combat" || event.repeat) return;
    if (this.pendingRhythm) {
      if (event.key === " " || event.code === "Space" || event.key === "Enter") {
        event.preventDefault();
        this.resolveRhythm();
      }
      return;
    }
    const tag = String(event.target?.tagName || "").toLowerCase();
    if (["input", "select", "textarea"].includes(tag)) return;
    if (event.key === " " || event.code === "Space") {
      event.preventDefault();
      this.endTurn();
      return;
    }
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      this.playCard(Number(event.key) - 1);
      return;
    }
    if (event.key.toLowerCase() === "z" && this.undoSnapshot) {
      event.preventDefault();
      this.undoLastCard();
    }
  }

  cleanup() {
    document.removeEventListener("keydown", this.keyHandler);
    document.body.classList.remove("combat-mode");
    clearTimeout(this.rhythmTimeout);
    clearInterval(this.rhythmInterval);
  }

  start(classId, endless = false) {
    this.run = endless
      ? engine.createEndlessRun({ classId, meta: loadMeta() })
      : engine.createRun(classId, { meta: loadMeta() });
    this.messages = [];
    this.screen = "map";
    this.persist();
    this.render();
  }

  load() {
    const run = loadGame();
    if (run) {
      this.run = run;
      this.screen = "map";
      this.render();
      return true;
    }
    return false;
  }

  persist() {
    if (!this.run) return;
    saveMeta(this.run.meta);
    if (this.screen === "map") {
      saveGame(this.run);
    }
  }

  exitToMenu() {
    this.persist();
    this.cleanup();
    this.onExit();
  }

  render() {
    if (!this.run) {
      this.onExit();
      return;
    }
    clear(this.root);
    const combat = this.screen === "combat";
    document.body.classList.toggle("combat-mode", combat);
    document.removeEventListener("keydown", this.keyHandler);
    if (combat) document.addEventListener("keydown", this.keyHandler);
    const shell = h("div", { class: `game-shell ${combat ? "combat-shell" : ""}`.trim() });
    if (combat) {
      shell.appendChild(this.renderCombat());
      this.root.appendChild(shell);
      return;
    }
    shell.appendChild(this.renderHeader());
    const main = h("main", { class: "game-main" });
    if (this.screen === "map") main.appendChild(this.renderMap());
    else if (this.screen === "reward") main.appendChild(this.renderReward());
    else if (this.screen === "weaponReward") main.appendChild(this.renderWeaponReward());
    else if (this.screen === "shop") main.appendChild(this.renderShop());
    else if (this.screen === "rest") main.appendChild(this.renderRest());
    else if (this.screen === "event") main.appendChild(this.renderEvent());
    else if (this.screen === "treasure") main.appendChild(this.renderTreasure());
    else if (this.screen === "notice") main.appendChild(this.renderNotice());
    else if (this.screen === "bossOffer") main.appendChild(this.renderBossOffer());
    else if (this.screen === "gameover") main.appendChild(this.renderGameOver());
    if (this.messages.length) {
      main.appendChild(panel("Diário", logView(this.messages, 30)));
    }
    shell.appendChild(main);
    this.root.appendChild(shell);
  }

  renderHeader() {
    const player = this.run.player;
    const header = h("header", { class: "topbar" });
    const identity = h(
      "div",
      { class: "identity" },
      h("div", { class: "eyebrow" }, `Ato ${this.run.act}${this.run.endless ? " · Infinito" : ""}`),
      h("h1", {}, `${player.char_class} · ${this.run.act <= MAX_ACT ? ACT_THEMES[this.run.act] : ACT_THEMES[MAX_ACT]}`),
      h(
        "div",
        { class: "top-stats" },
        chip("HP", `${player.hp}/${player.max_hp}`),
        chip("Ouro", player.gold),
        chip("Essência", this.run.meta.essence),
        chip("Andar", `${this.run.current_row + 1}/${this.run.layers.length}`),
      ),
    );
    header.appendChild(identity);
    const actions = h("div", { class: "top-actions" });
    actions.appendChild(button("Baralho", () => this.showDeck(), { className: "ghost small" }));
    actions.appendChild(button("Arsenal", () => this.showArsenal(), { className: "ghost small" }));
    actions.appendChild(
      button("Salvar", () => {
        this.persist();
        toast("Jogo salvo.");
      }, {
        className: "ghost small",
        disabled: this.screen !== "map",
        title: this.screen === "map" ? "Salvar progresso" : "Salve apenas no mapa",
      }),
    );
    actions.appendChild(button("Menu", () => this.exitToMenu(), { className: "ghost small" }));
    header.appendChild(actions);
    return header;
  }

  renderMap() {
    const run = this.run;
    const wrapper = h("div", { class: "map-screen" });
    wrapper.appendChild(
      panel(
        h(
          "div",
          { class: "map-head" },
          h(
            "div",
            {},
            h("div", { class: "eyebrow" }, this.run.endless ? "Modo Infinito" : `Ato ${run.act}`),
            h("h2", { class: "map-title" }, `Ato ${run.act} — ${ACT_THEMES[run.act] || ACT_THEMES[MAX_ACT]}`),
            h("p", { class: "muted" }, `Chefe: ${bossLabel(run.act)}`),
          ),
          h(
            "div",
            { class: "map-progress" },
            chip("Andar", `${run.current_row + 1}/${run.layers.length}`),
            chip("HP", `${run.player.hp}/${run.player.max_hp}`),
            chip("Ouro", run.player.gold),
          ),
        ),
        h(
          "div",
          { class: "map-legend" },
          ...Object.entries(SYMBOLS).map(([kind, symbol]) =>
            h("span", { class: `legend-node node-${kind}` }, `${symbol} ${NAMES[kind]}`),
          ),
        ),
      ),
    );
    const reachable = reachableColumns(run);
    const map = h("div", { class: "map-grid" });
    for (let row = run.layers.length - 1; row >= 0; row -= 1) {
      const layer = run.layers[row];
      const rowEl = h("div", { class: `map-layer ${row === run.current_row ? "current" : ""}` });
      rowEl.appendChild(h("span", { class: "map-row-label" }, `Andar ${row + 1}`));
      const nodes = h("div", { class: "map-nodes" });
      for (let col = 0; col < layer.length; col += 1) {
        const node = layer[col];
        const isReachable = row === run.current_row && reachable.includes(col);
        const isCurrent = row === run.current_row && run.current_col === col;
        nodes.appendChild(
            h(
              "button",
              {
                class: `map-node node-${node.kind} ${isReachable ? "reachable" : ""} ${
                  isCurrent ? "current" : ""
                } ${node.done ? "done" : ""}`,
                disabled: !isReachable,
                title: describeNode(node),
                dataset: { kind: node.kind },
                onClick: () => this.chooseNode(row, col),
              },
              h("span", { class: "map-node-core" }, h("strong", {}, node.done ? "x" : SYMBOLS[node.kind])),
              h("span", { class: "map-node-label" }, NAMES[node.kind]),
            ),
        );
      }
      rowEl.appendChild(nodes);
      map.appendChild(rowEl);
    }
    wrapper.appendChild(map);
    wrapper.appendChild(
      h(
        "div",
        { class: "map-actions" },
        button("Usar poção", () => this.showPotions(), { className: "secondary" }),
        button("Descansar não disponível", () => {}, { disabled: true, className: "ghost" }),
      ),
    );
    return wrapper;
  }

  chooseNode(row, col) {
    const node = this.run.layers[row]?.[col];
    if (!node) return;
    this.run.current_col = col;
    node.done = true;
    this.messages = [];
    if (["combate", "elite", "chefe"].includes(node.kind)) {
      const kind = node.kind === "combate" ? "normal" : node.kind === "elite" ? "elite" : "boss";
      this.beginCombat(kind);
    } else if (node.kind === "evento") {
      this.run.current_event = engine.rollEvent(this.run);
      this.screen = "event";
      this.render();
    } else if (node.kind === "descanso") {
      this.restUsed = false;
      this.screen = "rest";
      this.render();
    } else if (node.kind === "loja") {
      this.shop = engine.buildShop(this.run);
      this.screen = "shop";
      this.render();
    } else if (node.kind === "tesouro") {
      this.screen = "treasure";
      this.render();
    }
  }

  beginCombat(kind) {
    this.setup = engine.beginCombat(this.run, kind);
    this.messages = [...(this.setup.log || [])];
    this.selectedTarget = Math.max(
      0,
      this.setup.enemies.findIndex((enemy) => enemy.alive),
    );
    this.screen = "combat";
    this.render();
  }

  renderCombat() {
    const stage = h("div", { class: "combat-stage" });
    stage.appendChild(this.renderCombatHud());
    stage.appendChild(this.renderCombatArena());
    stage.appendChild(this.renderCombatLower());
    stage.appendChild(this.renderCombatHand());
    if (this.pendingRhythm) stage.appendChild(this.renderRhythmPrompt());
    return stage;
  }

  renderRhythmPrompt() {
    return h(
      "div",
      { class: "rhythm-overlay", role: "dialog", "aria-label": "Desafio de ritmo" },
      h("div", { class: "rhythm-card" },
        h("div", { class: "eyebrow" }, "Janela de impacto"),
        h("h2", {}, "Acerte o ritmo"),
        h("p", { class: "muted" }, "Aperte Espaço, Enter ou o botão quando o pulso entrar na faixa azul."),
        h("div", { class: "rhythm-track", "aria-hidden": "true" },
          h("span", { class: "rhythm-sweet-spot" }),
          h("span", { class: "rhythm-needle" }),
        ),
        button("Golpear no tempo", () => this.resolveRhythm(), { className: "primary big" }),
        h("span", { class: "muted tiny-text" }, "Acerto: +2 no primeiro golpe Â· Erro: sem penalidade"),
      ),
    );
  }

  renderCombatHud() {
    const player = this.run.player;
    const hud = h("section", { class: "combat-hud" });
    hud.appendChild(
      h(
        "div",
        { class: "hud-identity" },
        h("span", { class: "hero-emblem" }, classEmblem(player.class_id, player.char_class)),
        h(
          "div",
          { class: "hud-hp-wrap" },
          h(
            "div",
            { class: "hud-hp-head" },
            h("strong", { class: "hud-class" }, player.char_class),
            h("span", { class: "shield-badge hud-shield" }, h("span", { class: "shield-dot" }), "Escudo ", h("strong", {}, player.block())),
          ),
          meter(player.hp, player.max_hp, "player-hp"),
        ),
      ),
    );
    hud.appendChild(
      h(
        "div",
        { class: "hud-resources" },
        h(
          "div",
          { class: `energy-orb ${player.energy <= 0 ? "empty" : ""}`.trim(), title: "Energia" },
          h("strong", {}, player.energy),
          h("span", {}, `/${player.max_energy}`),
        ),
        h("span", { class: "gold-badge", title: "Ouro" }, h("span", { class: "gold-dot" }), h("strong", {}, player.gold)),
        player.class_id === "necromante"
          ? h(
              "span",
              { class: "soul-counter", title: "Almas acumuladas" },
              h("span", { class: "soul-gem" }),
              h("strong", {}, `Almas ${player.getStatus("almas")}/10`),
            )
          : null,
        player.class_id === "invocador"
          ? h(
              "span",
              { class: "spirit-slots", title: "Espíritos" },
              ...Array.from({ length: 3 }, (_, index) =>
                h("span", { class: `spirit-slot ${player.getStatus("espiritos") > index ? "filled" : ""}` }),
              ),
            )
          : null,
      ),
    );
    const weapon = player.equipped_weapon;
    const loadout = h("div", { class: "hud-loadout" });
    loadout.appendChild(
      h(
        "span",
        {
          class: "loadout-item weapon-chip",
          title: weapon ? `${weaponShort(weapon)} — ${weapon.description || ""}` : "Sem arma",
          dataset: { tip: weapon ? `${weaponShort(weapon)} — ${weapon.description || ""}` : "Sem arma" },
        },
        h("span", { class: "loadout-icon weapon-icon" }),
        h("span", { class: "loadout-text" }, weaponShort(weapon)),
      ),
    );
    const potions = h("div", { class: "potion-slots" });
    for (let index = 0; index < 3; index += 1) {
      const potionId = player.potions[index];
      const potion = potionId ? POTIONS[potionId] : null;
      potions.appendChild(
        h(
          "button",
          {
            class: `potion-slot ${potion ? "filled" : "empty"}`.trim(),
            type: "button",
            disabled: !potion,
            title: potion ? `${potion.name} — ${potion.description}` : "Espaço de poção vazio",
            dataset: { tip: potion ? `${potion.name} — ${potion.description}` : "Espaço de poção vazio" },
            onClick: () => {
              if (potion) this.usePotion(index);
            },
          },
          h("span", { class: "potion-icon" }),
          h("span", {}, potion ? potion.name.replace("Poção de ", "") : "—"),
        ),
      );
    }
    loadout.appendChild(potions);
    const relicPips = h("div", { class: "relic-pips" });
    if (player.relics.length) {
      for (const relicId of player.relics) {
        const relic = RELICS[relicId] || { name: relicId, desc: "" };
        relicPips.appendChild(
          h(
            "span",
            {
              class: "relic-pip",
              title: `${relic.name} — ${relic.desc}`,
              dataset: { tip: `${relic.name} — ${relic.desc}` },
            },
            h("span", { class: "relic-gem" }),
          ),
        );
      }
    } else {
      relicPips.appendChild(h("span", { class: "muted tiny-text" }, "Sem relíquias"));
    }
    loadout.appendChild(h("div", { class: "relic-wrap" }, h("span", { class: "loadout-label" }, "Relíquias"), relicPips));
    hud.appendChild(loadout);
    hud.appendChild(
      h(
        "div",
        { class: "hud-actions" },
        h(
          "div",
          { class: "pile-counts" },
          h("span", { class: "pile-count", title: "Comprar" }, h("strong", {}, player.draw_pile.length), "Compra"),
          h("span", { class: "pile-count", title: "Descartar" }, h("strong", {}, player.discard_pile.length), "Descarte"),
          h("span", { class: "pile-count", title: "Exaurir" }, h("strong", {}, player.exhaust_pile.length), "Exaurir"),
        ),
        h(
          "div",
          { class: "hud-buttons" },
          button("Baralho", () => this.showDeck(), { className: "ghost tiny" }),
          button(this.muted ? "Som: off" : "Mudo", () => {
            this.muted = !this.muted;
            localStorage.setItem("arcane-muted", this.muted ? "on" : "off");
            document.body.classList.toggle("muted-ui", this.muted);
            toast(this.muted ? "Som desativado." : "Som ativado.");
            this.render();
          }, { className: "ghost tiny" }),
          button("Menu", () => this.exitToMenu(), { className: "ghost tiny" }),
        ),
      ),
    );
    return hud;
  }

  renderCombatArena() {
    const player = this.run.player;
    const setup = this.setup;
    const arena = h("section", { class: "combat-arena" });
    const kind = portraitKind({ id: player.class_id, name: player.char_class });
    arena.appendChild(
      h(
        "article",
        { class: "hero-card" },
        h(
          "div",
          { class: "hero-card-head" },
          h("span", { class: "hero-tier" }, "HERÓI"),
          h("span", { class: "hero-weapon" }, weaponShort(player.equipped_weapon)),
        ),
        h("div", {
          class: `portrait hero-portrait portrait-${kind}`,
          html: portraitMarkup(kind),
        }),
        h("div", { class: "hero-name" }, player.char_class),
        meter(player.hp, player.max_hp, "player-hp hero-hp"),
        h(
          "div",
          { class: "hero-meta" },
          h("span", { class: "shield-badge" }, h("span", { class: "shield-dot" }), "Escudo ", h("strong", {}, player.block())),
          ...statusTags(player.statuses, 6),
        ),
        statusText(player.statuses)
          ? h("div", { class: "hero-status-line muted" }, statusText(player.statuses))
          : null,
      ),
    );
    const zone = h("div", { class: "enemy-zone" });
    zone.appendChild(
      h(
        "div",
        { class: "enemy-zone-head" },
        h("h3", {}, setup.kind === "boss" ? "Chefe" : setup.kind === "elite" ? "Elite" : "Inimigos"),
        h("span", { class: "muted" }, "Clique em um inimigo para mirar"),
      ),
    );
    const enemies = h("div", { class: "enemy-row" });
    setup.enemies.forEach((enemy, index) => {
      enemies.appendChild(
        enemyView(enemy, {
          selected: index === this.selectedTarget,
          elite: setup.kind === "elite" || this.run.combat_kind === "elite",
          onClick: () => {
            this.selectedTarget = index;
            this.render();
          },
        }),
      );
    });
    if (!setup.enemies.length) enemies.appendChild(emptyState("Nenhum inimigo."));
    zone.appendChild(enemies);
    arena.appendChild(zone);
    return arena;
  }

  renderCombatLower() {
    const target = this.setup?.enemies?.[this.selectedTarget];
    const lower = h("section", { class: "combat-lower" });
    lower.appendChild(
      h(
        "div",
        { class: "combat-log-panel" },
        h(
          "div",
          { class: "band-head" },
          h("h3", {}, "Registro de combate"),
          h("span", { class: "muted" }, `${this.messages.length} eventos`),
        ),
        logView(this.messages, 80),
      ),
    );
    lower.appendChild(
      h(
        "div",
        { class: "combat-controls" },
        h("div", { class: "turn-state" }, h("span", { class: "turn-dot" }), "Sua vez"),
        h("div", { class: "target-state muted" }, target ? `Alvo: ${target.name}` : "Selecione um alvo"),
        button("Encerrar turno (Espaço)", () => this.endTurn(), { className: "primary big" }),
        h(
          "div",
          { class: "combat-controls-row" },
          button("Baralho", () => this.showDeck(), { className: "ghost small" }),
          button("Arsenal", () => this.showArsenal(), { className: "ghost small" }),
          button("Desfazer", () => this.undoLastCard(), { className: "ghost small", disabled: !this.undoSnapshot, title: "Desfaz a última carta até outra ação (atalho Z)." }),
          button(`Ritmo: ${this.rhythmEnabled ? "ON" : "OFF"}`, () => {
            this.rhythmEnabled = !this.rhythmEnabled;
            localStorage.setItem("arcane-rhythm", this.rhythmEnabled ? "on" : "off");
            toast(this.rhythmEnabled ? "Ritmo ativado." : "Ritmo desativado.");
            this.render();
          }, { className: "ghost small", title: "Acertar ataques no tempo concede +2 de dano no primeiro golpe." }),
          button("Poções", () => this.showPotions(), { className: "ghost small" }),
        ),
      ),
    );
    return lower;
  }

  renderCombatHand() {
    const player = this.run.player;
    const band = h("section", { class: "combat-hand" });
    band.appendChild(
      h(
        "div",
        { class: "hand-head" },
        h("h3", {}, `Mão · ${player.hand.length}`),
        h("span", { class: "muted" }, "1-9 ou clique para jogar"),
      ),
    );
    band.appendChild(
      h(
        "div",
        { class: "hand-row" },
        ...player.hand.map((card, index) =>
          cardView(card, {
            disabled: card.cost > player.energy || Boolean(this.pendingRhythm),
            onClick: () => this.playCard(index),
          }),
        ),
        player.hand.length ? null : emptyState("Sua mão está vazia."),
      ),
    );
    return band;
  }

  playCard(index) {
    if (!this.setup) return;
    if (this.pendingRhythm) return;
    const card = this.run.player.hand[index];
    const hasAttack = (card?.effects || []).some((effect) =>
      ["damage", "damage_all", "damage_per_strike"].includes(effect.type),
    );
    if (this.rhythmEnabled && hasAttack) {
      this.pendingRhythm = { cardIndex: index, startedAt: performance.now() };
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        this.rhythmInterval = setInterval(() => {
          const phase = ((performance.now() - this.pendingRhythm?.startedAt || 0) % 1600) / 1600;
          document.querySelector(".rhythm-overlay")?.classList.toggle("in-window", phase >= 0.43 && phase <= 0.57);
        }, 32);
      }
      this.rhythmTimeout = setTimeout(() => this.resolveRhythm(), 4800);
      this.render();
      return;
    }
    this.resolveCard(index, false);
  }

  resolveRhythm() {
    if (!this.pendingRhythm) return;
    const { cardIndex, startedAt } = this.pendingRhythm;
    const phase = ((performance.now() - startedAt) % 1600) / 1600;
    const success = phase >= 0.43 && phase <= 0.57;
    this.pendingRhythm = null;
    clearTimeout(this.rhythmTimeout);
    clearInterval(this.rhythmInterval);
    if (!success) toast("Fora do ritmo. O golpe ainda acerta normalmente.");
    this.resolveCard(cardIndex, success);
  }

  resolveCard(index, rhythmSuccess) {
    if (!this.setup) return;
    this.undoSnapshot = {
      run: engine.serializeState(this.run),
      enemies: JSON.parse(JSON.stringify(this.setup.enemies)),
      setupLog: [...this.setup.log],
      messages: [...this.messages],
      kind: this.setup.kind,
    };
    const target = this.setup.enemies[this.selectedTarget];
    const response = engine.resolveCardPlay(this.run, this.setup, index, target, rhythmSuccess ? 1 : 0);
    if (!response.ok) {
      toast(response.messages[0] || "Ação inválida.", "error");
      return;
    }
    this.messages.push(...response.messages);
    playUiSound(response.payload.card?.ctype === "ataque" ? "attack" : "magic");
    if (rhythmSuccess) toast("Ritmo perfeito! +2 de dano.");
    this.afterCombatAction();
  }

  undoLastCard() {
    if (!this.undoSnapshot) return;
    const snapshot = this.undoSnapshot;
    this.run = engine.deserializeState(snapshot.run);
    this.setup = {
      enemies: snapshot.enemies.map((data) => Object.assign(new Enemy(data), data)),
      log: [...snapshot.setupLog],
      kind: snapshot.kind,
    };
    this.messages = [...snapshot.messages];
    this.undoSnapshot = null;
    toast("Última carta desfeita.");
    this.render();
  }

  usePotion(index) {
    this.undoSnapshot = null;
    const response = engine.usePotion(this.run, index, this.setup);
    if (!response.ok) {
      toast(response.messages[0] || "Poção inválida.", "error");
      return;
    }
    this.messages.push(...response.messages);
    this.render();
  }

  afterCombatAction() {
    if (!this.run.player.alive) {
      this.endRun("dead");
      return;
    }
    if (this.setup && this.setup.enemies.every((enemy) => !enemy.alive)) {
      this.completeCombat();
      return;
    }
    this.render();
  }

  endTurn() {
    if (!this.setup || this.pendingRhythm) return;
    this.undoSnapshot = null;
    const pre = engine.endPlayerTurnPre(this.run, this.setup);
    this.messages.push(...pre.messages);
    if (!pre.ok) {
      this.endRun("dead");
      return;
    }
    const phase = engine.runEnemyPhase(this.run, this.setup);
    this.messages.push(...phase.messages);
    if (!phase.ok) {
      this.endRun("dead");
      return;
    }
    this.afterCombatAction();
  }

  completeCombat() {
    this.undoSnapshot = null;
    playUiSound("win");
    const kind = this.setup.kind || this.run.combat_kind || "normal";
    const result = engine.finishCombat(this.run, this.setup, kind);
    this.messages.push(...result.messages);
    this.setup = null;
    if (!result.ok) {
      this.endRun("dead");
      return;
    }
    this.pendingKind = kind;
    this.pendingWeapon = result.payload.weapon || null;
    this.rewardChoices = engine.rollRewardChoices(this.run, kind);
    this.screen = "reward";
    this.render();
  }

  renderReward() {
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        "Recompensa de combate",
        h("p", { class: "muted" }, "Escolha uma carta para adicionar ao seu baralho."),
        h(
          "div",
          { class: "card-choice-row" },
          ...this.rewardChoices.map((card) =>
            cardView(card, { onClick: () => this.takeReward(card) }),
          ),
        ),
        button("Seguir sem carta", () => this.takeReward(null), { className: "ghost" }),
      ),
    );
    return wrapper;
  }

  takeReward(card) {
    const response = engine.takeReward(this.run, card);
    this.messages.push(...response.messages);
    if (this.pendingWeapon) {
      this.screen = "weaponReward";
      this.render();
      return;
    }
    this.finalizeCombatRewards();
  }

  renderWeaponReward() {
    const weapon = this.pendingWeapon;
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        "Arma encontrada",
        h("h3", {}, weaponShort(weapon)),
        h("p", { class: "muted" }, weapon.description || ""),
        h("p", {}, `Raridade: ${weapon.rarity} · Afinidade: ${weapon.class_affinity}`),
        h(
          "div",
          { class: "combat-actions" },
          button("Equipar", () => this.resolveWeapon("equipar"), { className: "primary" }),
          button("Aprimorar", () => this.resolveWeapon("aprimorar"), { className: "secondary" }),
          button("Desmontar", () => this.resolveWeapon("desmontar"), { className: "danger" }),
          button("Guardar", () => this.resolveWeapon("guardar"), { className: "ghost" }),
        ),
      ),
    );
    return wrapper;
  }

  resolveWeapon(action) {
    const response = engine.resolveWeaponChoice(this.run, this.pendingWeapon, action);
    if (!response.ok) {
      toast(response.messages[0] || "Não foi possível.", "error");
      return;
    }
    this.messages.push(...response.messages);
    this.pendingWeapon = null;
    this.finalizeCombatRewards();
  }

  finalizeCombatRewards() {
    if (this.pendingKind === "elite" || this.pendingKind === "boss") {
      const relic = engine.eliteRelic(this.run);
      this.messages.push(...relic.messages);
    }
    if (this.pendingKind === "boss") {
      if (this.run.act < MAX_ACT) {
        const advance = engine.advanceAct(this.run);
        this.messages.push(...advance.messages);
        this.screen = "map";
        this.persist();
        this.render();
      } else {
        this.screen = "bossOffer";
        this.persist();
        this.render();
      }
      return;
    }
    this.advanceNode();
  }

  advanceNode() {
    const node = this.run.layers[this.run.current_row]?.[this.run.current_col];
    if (node?.kind !== "chefe") {
      this.run.current_row += 1;
      this.run.floor += 1;
    }
    this.setup = null;
    this.shop = null;
    this.pendingKind = null;
    this.screen = "map";
    this.persist();
    this.render();
  }

  renderShop() {
    const shop = this.shop;
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        `Loja · ${this.run.player.gold} ouro`,
        h(
          "div",
          { class: "shop-grid" },
          ...shop.cards.map((card, index) =>
            card
              ? cardView(card, {
                  disabled: this.run.player.gold < shop.prices[index],
                  onClick: () => this.buyCard(index),
                  compact: true,
                })
              : h("div", { class: "sold-out" }, "Vendido"),
          ),
        ),
      ),
    );
    const offers = h("div", { class: "offer-list" });
    const row = (label, price, available, onClick) =>
      h(
        "div",
        { class: "offer-row" },
        h("span", {}, label),
        button(`${price} ouro`, onClick, {
          className: "tiny secondary",
          disabled: !available || this.run.player.gold < price,
        }),
      );
    offers.appendChild(
      row(
        shop.relic ? `Relíquia: ${RELICS[shop.relic]?.name || shop.relic}` : "Relíquia esgotada",
        shop.relic_price,
        Boolean(shop.relic),
        () => this.buyRelic(),
      ),
    );
    offers.appendChild(
      row(
        shop.weapon ? `Arma: ${weaponShort(shop.weapon)}` : "Arma esgotada",
        shop.weapon_price,
        Boolean(shop.weapon),
        () => this.buyWeapon(),
      ),
    );
    offers.appendChild(
      row(
        shop.potion ? `Poção: ${POTIONS[shop.potion]?.name || shop.potion}` : "Poção esgotada",
        shop.potion_price,
        Boolean(shop.potion),
        () => this.buyPotion(),
      ),
    );
    offers.appendChild(
      row(
        `Remover carta do baralho`,
        shop.remove_price,
        true,
        () => this.showDeck("remove"),
      ),
    );
    offers.appendChild(
      row(
        `Curar ${shop.heal_amount} HP`,
        shop.heal_price,
        this.run.player.hp < this.run.player.max_hp,
        () => this.healShop(),
      ),
    );
    wrapper.appendChild(panel("Outros serviços", offers));
    wrapper.appendChild(button("Sair da loja", () => this.advanceNode(), { className: "primary" }));
    return wrapper;
  }

  buyCard(index) {
    const response = engine.buyShopCard(this.run, this.shop, index);
    this.applyResolution(response, () => {
      this.persist();
      this.render();
    });
  }

  buyRelic() {
    const response = engine.buyShopRelic(this.run, this.shop);
    this.applyResolution(response, () => {
      this.persist();
      this.render();
    });
  }

  buyWeapon() {
    const response = engine.buyShopWeapon(this.run, this.shop);
    this.applyResolution(response, () => {
      this.persist();
      this.render();
    });
  }

  buyPotion() {
    const response = engine.buyShopPotion(this.run, this.shop);
    this.applyResolution(response, () => {
      this.persist();
      this.render();
    });
  }

  healShop() {
    const response = engine.shopHeal(this.run, this.shop);
    this.applyResolution(response, () => {
      this.persist();
      this.render();
    });
  }

  applyResolution(response, after = null) {
    if (!response.ok) {
      toast(response.messages[0] || "Ação inválida.", "error");
      return false;
    }
    this.messages.push(...response.messages);
    if (after) after();
    return true;
  }

  renderRest() {
    const player = this.run.player;
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        "Fogueira / Descanso",
        h("p", { class: "muted" }, "Recupere forças ou aprimore uma carta antes de continuar."),
        h("div", { class: "player-stats" }, chip("HP", `${player.hp}/${player.max_hp}`)),
        h(
          "div",
          { class: "combat-actions" },
          button(
            this.restUsed ? "Já descansou" : `Descansar (+${Math.max(1, Math.trunc(player.max_hp * 0.3))} HP)`,
            () => this.rest(),
            { disabled: this.restUsed, className: "primary" },
          ),
          button("Aprimorar carta", () => this.showDeck("upgrade"), { className: "secondary" }),
          button("Continuar viagem", () => this.advanceNode(), { className: "ghost" }),
        ),
      ),
    );
    return wrapper;
  }

  rest() {
    const response = engine.restHeal(this.run);
    this.restUsed = true;
    this.applyResolution(response, () => {
      this.persist();
      this.render();
    });
  }

  renderEvent() {
    const event = this.run.current_event;
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        `Evento: ${event.name}`,
        h("p", { class: "event-text" }, event.text),
        h(
          "div",
          { class: "option-stack" },
          ...event.options.map((option, index) =>
            button(
              option.label,
              () => this.chooseEvent(index),
              { className: index === 0 ? "primary" : "secondary" },
            ),
          ),
        ),
      ),
    );
    return wrapper;
  }

  chooseEvent(index) {
    const option = this.run.current_event.options[index];
    const response = engine.resolveEvent(this.run, option);
    this.messages.push(...response.messages);
    if (!response.ok) {
      this.endRun("dead");
      return;
    }
    this.showNotice("Resultado do evento", response.messages, () => this.advanceNode());
  }

  renderTreasure() {
    const keys = Object.keys(TREASURE_OPTIONS);
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        "Tesouro",
        h("p", { class: "muted" }, "Você encontra um baú esquecido pelo tempo."),
        h(
          "div",
          { class: "option-stack" },
          ...keys.map((key) =>
            button(
              TREASURE_OPTIONS[key],
              () => this.chooseTreasure(key),
              { className: key === "seguir" ? "ghost" : "secondary" },
            ),
          ),
        ),
      ),
    );
    return wrapper;
  }

  chooseTreasure(choice) {
    const response = engine.resolveTreasure(this.run, choice);
    this.messages.push(...response.messages);
    this.showNotice("Tesouro", response.messages, () => this.advanceNode());
  }

  showNotice(title, messages, onContinue) {
    this.notice = { title, messages, onContinue };
    this.screen = "notice";
    this.persist();
    this.render();
  }

  renderNotice() {
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        this.notice?.title || "Aviso",
        h("div", { class: "notice-messages" }, ...(this.notice?.messages || []).map((text) => h("p", {}, text))),
        button("Continuar", () => {
          const next = this.notice?.onContinue;
          this.notice = null;
          if (next) next();
        }, { className: "primary" }),
      ),
    );
    return wrapper;
  }

  renderBossOffer() {
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        "Chefe derrotado",
        h("p", {}, "Você derrotou a Deusa da Morte e concluiu a campanha de 5 atos!"),
        h("p", { class: "muted" }, "Deseja encerrar a jornada ou continuar no Modo Infinito?"),
        h(
          "div",
          { class: "combat-actions" },
          button("Encerrar jornada (vitória)", () => this.endRun("won"), { className: "primary" }),
          button("Continuar no Modo Infinito", () => this.continueEndless(), { className: "secondary" }),
        ),
      ),
    );
    return wrapper;
  }

  continueEndless() {
    if (this.run.act < MAX_ACT + 1) {
      const response = engine.enterEndlessMode(this.run);
      this.messages.push(...response.messages);
    } else {
      const response = engine.advanceAct(this.run);
      this.messages.push(...response.messages);
    }
    this.screen = "map";
    this.persist();
    this.render();
  }

  endRun(outcome) {
    const response = engine.finishRun(this.run, outcome);
    this.summary = response.payload;
    saveMeta(this.run.meta);
    clearSave();
    this.screen = "gameover";
    this.messages = [];
    this.render();
  }

  renderGameOver() {
    const summary = this.summary || {};
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      panel(
        summary.outcome === "won" ? "Vitória!" : "Fim da jornada",
        h(
          "div",
          { class: "summary-grid" },
          statLine("Classe", summary.classe || "-"),
          statLine("Ato", summary.ato || "-"),
          statLine("HP", `${summary.hp ?? 0}/${summary.max_hp ?? 0}`),
          statLine("Ouro", summary.ouro ?? 0),
          statLine("Cartas", summary.cartas ?? 0),
          statLine("Relíquias", summary.reliquias ?? 0),
          statLine("Essência", summary.essencia ?? 0),
          statLine("Melhor Ato Infinito", summary.melhor_ato_infinito ?? 0),
        ),
        h(
          "div",
          { class: "combat-actions" },
          button("Voltar ao menu", () => {
            this.cleanup();
            this.onExit();
          }, { className: "primary" }),
        ),
      ),
    );
    return wrapper;
  }

  showDeck(mode = "view") {
    const player = this.run.player;
    const grid = h("div", { class: "deck-grid" });
    if (!player.deck.length) grid.appendChild(emptyState("Baralho vazio."));
    player.deck.forEach((card, index) => {
      grid.appendChild(
        cardView(card, {
          compact: true,
          onClick:
            mode === "view"
              ? null
              : () => {
                  if (mode === "upgrade") this.upgradeDeckCard(index);
                  else if (mode === "remove") this.removeDeckCard(index);
                },
        }),
      );
    });
    const relicNames = player.relics
      .map((relicId) => RELICS[relicId]?.name || relicId)
      .join(", ");
    const body = h(
      "div",
      {},
      h("p", { class: "muted" }, `${player.deck.length} cartas · Relíquias: ${player.relics.length}`),
      relicNames ? h("p", { class: "muted" }, relicNames) : null,
      grid,
    );
    modal(
      mode === "upgrade" ? "Aprimorar carta" : mode === "remove" ? "Remover carta" : "Baralho e relíquias",
      body,
    );
  }

  upgradeDeckCard(index) {
    const response = engine.upgradeCard(this.run, index);
    if (!response.ok) {
      toast(response.messages[0], "error");
      return;
    }
    toast(response.messages[0]);
    document.querySelector(".modal-overlay")?.remove();
    this.persist();
    this.render();
  }

  removeDeckCard(index) {
    const response = engine.shopRemove(this.run, this.shop, index);
    if (!response.ok) {
      toast(response.messages[0], "error");
      return;
    }
    toast(response.messages[0]);
    document.querySelector(".modal-overlay")?.remove();
    this.persist();
    this.render();
  }

  showPotions() {
    const player = this.run.player;
    const content = h("div", { class: "option-stack" });
    if (!player.potions.length) content.appendChild(emptyState("Você não tem poções."));
    player.potions.forEach((potionId, index) => {
      const potion = POTIONS[potionId];
      content.appendChild(
        h(
          "div",
          { class: "offer-row" },
          h("span", {}, `${potion?.name || potionId} · ${potion?.description || ""}`),
          button("Usar", () => {
            const response = engine.usePotion(this.run, index, this.setup);
            if (!response.ok) {
              toast(response.messages[0], "error");
              return;
            }
            this.messages.push(...response.messages);
            document.querySelector(".modal-overlay")?.remove();
            this.persist();
            this.render();
          }, { className: "tiny secondary" }),
        ),
      );
    });
    modal("Poções", content);
  }

  showArsenal() {
    const player = this.run.player;
    const content = h("div", { class: "option-stack" });
    content.appendChild(h("p", { class: "muted" }, `Equipada: ${weaponShort(player.equipped_weapon)}`));
    if (!player.weapons.length) content.appendChild(emptyState("Nenhuma arma no arsenal."));
    player.weapons.forEach((weapon) => {
      content.appendChild(
        h(
          "div",
          { class: "weapon-row" },
          h(
            "div",
            {},
            h("strong", {}, weaponShort(weapon)),
            h("div", { class: "muted" }, weapon.description || ""),
          ),
          h(
            "div",
            { class: "weapon-actions" },
            button("Equipar", () => this.weaponAction(weapon, "equipar"), {
              className: "tiny secondary",
            }),
            button("Aprimorar", () => this.weaponAction(weapon, "aprimorar"), {
              className: "tiny secondary",
            }),
            button("Desmontar", () => this.weaponAction(weapon, "desmontar"), {
              className: "tiny danger",
            }),
          ),
        ),
      );
    });
    modal("Arsenal", content);
  }

  weaponAction(weapon, action) {
    const response =
      action === "equipar"
        ? (() => {
            engine.equipWeapon(this.run.player, weapon);
            return { ok: true, messages: [`Equipada: ${weaponShort(weapon)}.`] };
          })()
        : engine.resolveWeaponChoice(this.run, weapon, action);
    if (!response.ok) {
      toast(response.messages[0] || "Ação inválida.", "error");
      return;
    }
    toast(response.messages[0]);
    document.querySelector(".modal-overlay")?.remove();
    this.persist();
    this.render();
  }

  showClassPicker(endless = false) {
    const wrapper = h("div", { class: "screen-stack" });
    const classes = h("div", { class: "class-grid" });
    for (const [classId, definition] of Object.entries(CLASSES)) {
      classes.appendChild(
        h(
          "button",
          { class: "class-card", type: "button", onClick: () => this.start(classId, endless) },
          h("h3", {}, definition.name),
          h("p", { class: "muted" }, definition.description),
          h("div", { class: "class-stats" }, chip("HP", definition.max_hp), chip("Energia", definition.max_energy), chip("Ouro", definition.gold)),
        ),
      );
    }
    wrapper.appendChild(
      panel(
        endless ? "Escolha sua classe · Modo Infinito" : "Escolha sua classe",
        endless
          ? h("p", { class: "muted" }, "A jornada começa no Ato 6. Cada chefe derrotado permite avançar para o próximo ciclo.")
          : null,
        classes,
      ),
    );
    clear(this.root);
    const shell = h("div", { class: "game-shell" });
    shell.appendChild(
      h(
        "header",
        { class: "topbar" },
        h(
          "div",
          { class: "identity" },
          h("div", { class: "eyebrow" }, endless ? "Modo Infinito" : "Nova corrida"),
          h("h1", {}, "Crônicas das Cartas Arcanas"),
        ),
        button("Voltar", () => this.onExit(), { className: "ghost small" }),
      ),
    );
    shell.appendChild(h("main", { class: "game-main" }, wrapper));
    this.root.appendChild(shell);
  }
}
