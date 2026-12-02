import { CLASSES } from "../../shared/data/classes.js";
import { MULTIPLAYER_CARDS } from "../../shared/data/multiplayer.js";
import { MultiplayerGame } from "../../shared/multiplayer.js";
import { clear, h, button, chip, panel, meter, logView, toast, emptyState, playUiSound } from "./ui.js";

function classOptions(selected) {
  return Object.entries(CLASSES).map(([classId, definition]) =>
    h("option", { value: classId, selected: classId === selected }, definition.name),
  );
}

function cardLabel(cardId) {
  const card = MULTIPLAYER_CARDS[cardId];
  if (!card) return cardId;
  const parts = [];
  if (card.damage) parts.push(`${card.damage}${card.hits > 1 ? `x${card.hits}` : ""} dano`);
  if (card.block) parts.push(`${card.block} escudo`);
  if (card.heal) parts.push(`cura ${card.heal}`);
  if (card.team_block) parts.push(`${card.team_block} escudo para aliados`);
  if (card.team_heal) parts.push(`cura ${card.team_heal} HP para aliados`);
  return `${card.name} · ${parts.join(" · ") || "efeito"}`;
}

export class MultiplayerView {
  constructor(root, options = {}) {
    this.root = root;
    this.onExit = options.onExit || (() => {});
    this.screen = "setup";
    this.mode = "online";
    this.name = `Jogador ${Math.floor(Math.random() * 900 + 100)}`;
    this.classId = "guerreiro";
    this.joinCode = "";
    this.maxPlayers = 2;
    this.pvp = false;
    this.localCount = 2;
    this.localNames = ["Jogador 1", "Jogador 2", "Jogador 3", "Jogador 4"];
    this.localClasses = ["guerreiro", "mago", "ladino", "guardiao"];
    this.localGame = null;
    this.snapshot = null;
    this.index = 0;
    this.host = 0;
    this.code = "";
    this.messages = [];
    this.selectedTarget = 0;
    this.ws = null;
    this.reconnectInfo = this.readReconnectInfo();
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.reconnectStarted = false;
    this.rhythmEnabled = localStorage.getItem("arcane-rhythm") !== "off";
    this.muted = localStorage.getItem("arcane-muted") === "on";
    document.body.classList.toggle("muted-ui", this.muted);
    this.pendingRhythm = null;
    this.rhythmTimeout = null;
    this.rhythmInterval = null;
    this.keyHandler = (event) => this.handleKey(event);
  }

  handleKey(event) {
    if (this.screen !== "game" || event.repeat) return;
    if (this.pendingRhythm) {
      if (event.key === " " || event.code === "Space" || event.key === "Enter") {
        event.preventDefault();
        this.resolveRhythm();
      }
      return;
    }
    const tag = String(event.target?.tagName || "").toLowerCase();
    if (["input", "select", "textarea", "button", "a"].includes(tag)) return;
    const data = this.data();
    const state = data.state;
    const actorIndex = this.localGame ? state.active_index : data.index;
    const isTurn = this.localGame || actorIndex === data.index;
    if (!isTurn || state.status !== "playing") return;
    if (event.key === " " || event.code === "Space") {
      event.preventDefault();
      this.endTurn();
      return;
    }
    if (/^[1-9]$/.test(event.key)) {
      const hand = state.players[actorIndex]?.hand || [];
      if (Number(event.key) <= hand.length) {
        event.preventDefault();
        this.playCard(Number(event.key) - 1);
      }
    }
  }

  render() {
    clear(this.root);
    document.removeEventListener("keydown", this.keyHandler);
    if (this.screen === "game") document.addEventListener("keydown", this.keyHandler);
    const shell = h("div", { class: "game-shell" });
    shell.appendChild(
      h(
        "header",
        { class: "topbar" },
        h(
          "div",
          { class: "identity" },
          h("div", { class: "eyebrow" }, "Multijogador"),
          h("h1", {}, this.code ? `Sala ${this.code}` : "Crônicas das Cartas Arcanas"),
        ),
        h(
          "div",
          { class: "top-actions" },
          button("Sair", () => this.exit(), { className: "ghost small" }),
        ),
      ),
    );
    const main = h("main", { class: "game-main" });
    if (this.screen === "setup") main.appendChild(this.renderSetup());
    else if (this.screen === "lobby") main.appendChild(this.renderLobby());
    else if (this.screen === "game") main.appendChild(this.renderGame());
    else if (this.screen === "finished") main.appendChild(this.renderFinished());
    shell.appendChild(main);
    this.root.appendChild(shell);
    if (this.reconnectInfo && !this.reconnectStarted) {
      this.reconnectStarted = true;
      queueMicrotask(() => this.reconnectOnline());
    }
  }

  readReconnectInfo() {
    try { return JSON.parse(sessionStorage.getItem("arcane-mp-session") || "null"); }
    catch { return null; }
  }

  saveReconnectInfo(info) {
    this.reconnectInfo = info;
    try {
      if (info) sessionStorage.setItem("arcane-mp-session", JSON.stringify(info));
      else sessionStorage.removeItem("arcane-mp-session");
    } catch { /* Session storage is optional. */ }
  }

  renderSetup() {
    const wrapper = h("div", { class: "screen-stack" });
    wrapper.appendChild(
      h(
        "div",
        { class: "mode-tabs" },
        button("Online / LAN", () => {
          this.mode = "online";
          this.render();
        }, { className: this.mode === "online" ? "primary" : "ghost" }),
        button("Local / Hotseat", () => {
          this.mode = "local";
          this.render();
        }, { className: this.mode === "local" ? "primary" : "ghost" }),
      ),
    );

    if (this.mode === "local") {
      wrapper.appendChild(this.renderLocalSetup());
    } else {
      wrapper.appendChild(this.renderOnlineSetup());
    }
    return wrapper;
  }

  renderLocalSetup() {
    const rows = [];
    for (let index = 0; index < this.localCount; index += 1) {
      rows.push(
        h(
          "div",
          { class: "local-row" },
          h("span", { class: "slot-index" }, index + 1),
          h("input", {
            value: this.localNames[index],
            maxlength: 24,
            onInput: (event) => {
              this.localNames[index] = event.currentTarget.value;
            },
          }),
          h(
            "select",
            {
              onChange: (event) => {
                this.localClasses[index] = event.currentTarget.value;
              },
            },
            ...classOptions(this.localClasses[index]),
          ),
        ),
      );
    }
    const countSelect = h(
      "select",
      {
        onChange: (event) => {
          this.localCount = Number(event.currentTarget.value);
          this.render();
        },
      },
      ...[2, 3, 4].map((value) =>
        h("option", { value, selected: this.localCount === value }, `${value} jogadores`),
      ),
    );
    return panel(
      "Partida local",
      h("p", { class: "muted" }, "Turnos no mesmo dispositivo, cooperação ou PvP."),
      h("div", { class: "form-row" }, h("label", {}, "Jogadores"), countSelect),
      h("div", { class: "local-list" }, ...rows),
      h(
        "label",
        { class: "check-row" },
        h("input", {
          type: "checkbox",
          checked: this.pvp,
          onChange: (event) => {
            this.pvp = event.currentTarget.checked;
          },
        }),
        " Modo PvP",
      ),
      button("Iniciar partida local", () => this.startLocal(), { className: "primary" }),
    );
  }

  renderOnlineSetup() {
    return h(
      "div",
      { class: "two-columns" },
      panel(
        "Criar sala",
        h("div", { class: "form-row" }, h("label", {}, "Nome"), h("input", { value: this.name, maxlength: 24, onInput: (event) => { this.name = event.currentTarget.value; } })),
        h("div", { class: "form-row" }, h("label", {}, "Classe"), h("select", { onChange: (event) => { this.classId = event.currentTarget.value; } }, ...classOptions(this.classId))),
        h("div", { class: "form-row" }, h("label", {}, "Jogadores"), h("select", { onChange: (event) => { this.maxPlayers = Number(event.currentTarget.value); } }, ...[2, 3, 4].map((value) => h("option", { value, selected: this.maxPlayers === value }, `${value} jogadores`)))),
        h("label", { class: "check-row" }, h("input", { type: "checkbox", checked: this.pvp, onChange: (event) => { this.pvp = event.currentTarget.checked; } }), " Modo PvP"),
        button("Criar sala", () => this.createRoom(), { className: "primary" }),
      ),
      panel(
        "Entrar em sala",
        h("div", { class: "form-row" }, h("label", {}, "Nome"), h("input", { value: this.name, maxlength: 24, onInput: (event) => { this.name = event.currentTarget.value; } })),
        h("div", { class: "form-row" }, h("label", {}, "Classe"), h("select", { onChange: (event) => { this.classId = event.currentTarget.value; } }, ...classOptions(this.classId))),
        h("div", { class: "form-row" }, h("label", {}, "Código"), h("input", { value: this.joinCode, maxlength: 6, placeholder: "ABCD", onInput: (event) => { this.joinCode = event.currentTarget.value.toUpperCase(); } })),
        button("Entrar", () => this.joinRoom(), { className: "secondary" }),
      ),
    );
  }

  startLocal() {
    this.localGame = new MultiplayerGame({
      mode: "local",
      playerNames: this.localNames.slice(0, this.localCount),
      playerClasses: this.localClasses.slice(0, this.localCount),
      maxPlayers: this.localCount,
      pvp: this.pvp,
    });
    this.screen = "game";
    this.code = "LOCAL";
    this.render();
  }

  connect(silent = false) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const protocol = location.protocol === "https:" ? "wss" : "ws";
      const socket = new WebSocket(`${protocol}://${location.host}/ws`);
      this.ws = socket;
      socket.addEventListener("open", () => resolve());
      socket.addEventListener("message", (event) => this.handleMessage(event));
      socket.addEventListener("error", () => {
        if (!silent) toast("Falha ao conectar ao servidor.", "error");
        reject(new Error("websocket"));
      });
      socket.addEventListener("close", () => {
        if (this.ws !== socket) return;
        this.ws = null;
        if (this.reconnectInfo) this.scheduleReconnect();
        else if (this.screen !== "setup") {
          toast("Conexão encerrada.", "error");
          this.screen = "setup";
          this.render();
        }
      });
    });
  }

  async createRoom() {
    try {
      await this.connect();
      this.ws.send(
        JSON.stringify({
          type: "create_room",
          name: this.name,
          classId: this.classId,
          maxPlayers: this.maxPlayers,
          pvp: this.pvp,
        }),
      );
    } catch {
      return;
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer || this.reconnectAttempts >= 35) {
      if (this.reconnectAttempts >= 35) toast("NÃ£o foi possÃ­vel reconectar. A sala pode ter expirado.", "error");
      return;
    }
    this.reconnectAttempts += 1;
    if (this.reconnectAttempts === 1) toast("ConexÃ£o perdida. Tentando reconectar...", "error");
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectOnline();
    }, 1500);
  }

  async reconnectOnline() {
    if (!this.reconnectInfo) return;
    try {
      await this.connect(true);
      this.ws.send(JSON.stringify({ type: "reconnect_room", ...this.reconnectInfo }));
    } catch {
      this.scheduleReconnect();
    }
  }

  async joinRoom() {
    if (!this.joinCode.trim()) {
      toast("Informe o código da sala.", "error");
      return;
    }
    try {
      await this.connect();
      this.ws.send(
        JSON.stringify({
          type: "join_room",
          code: this.joinCode,
          name: this.name,
          classId: this.classId,
        }),
      );
    } catch {
      return;
    }
  }

  handleMessage(event) {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message.type === "welcome") return;
    if (message.type === "room_created" || message.type === "room_joined") {
      this.code = message.code;
      this.index = message.index;
      if (message.token) this.saveReconnectInfo({ code: message.code, token: message.token });
      this.screen = "lobby";
      toast(`Sala ${message.code}.`);
      this.render();
      return;
    }
    if (message.type === "room_reconnected") {
      this.code = message.code;
      this.index = message.index;
      this.reconnectAttempts = 0;
      this.reconnectWaitNotice = false;
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
      toast("Reconectado Ã  partida.");
      return;
    }
    if (message.type === "state") {
      this.snapshot = message.snapshot;
      this.index = message.index;
      this.host = message.host;
      this.code = message.code;
      const status = message.snapshot?.state?.status;
      this.screen = status === "finished" ? "finished" : status === "lobby" ? "lobby" : "game";
      this.render();
      return;
    }
    if (message.type === "result") {
      if (Array.isArray(message.messages)) this.messages.push(...message.messages);
      if (message.ok && this.lastActionType === "play_card") playUiSound("attack");
      this.lastActionType = null;
      if (message.ok === false) toast(message.messages?.[0] || "Ação inválida.", "error");
      return;
    }
    if (message.type === "error") {
      if (this.reconnectInfo && message.code === "reconnect_pending") {
        if (!this.reconnectWaitNotice) toast("Aguardando a conexao anterior encerrar...");
        this.reconnectWaitNotice = true;
        this.ws?.close();
        this.scheduleReconnect();
        return;
      }
      toast(message.message || "Erro.", "error");
      if (this.reconnectInfo && message.code === "reconnect_failed") {
        this.saveReconnectInfo(null);
        this.reconnectAttempts = 35;
        this.screen = "setup";
        this.render();
      }
      return;
    }
    if (message.type === "left_room") {
      document.removeEventListener("keydown", this.keyHandler);
      this.ws?.close();
      this.ws = null;
      this.onExit();
    }
  }

  data() {
    if (this.localGame) {
      return {
        state: this.localGame.state,
        lobby: this.localGame.lobby,
        index: this.localGame.state.active_index,
        host: 0,
      };
    }
    return {
      state: this.snapshot?.state || { players: [], enemies: [], status: "lobby", log: [] },
      lobby: this.snapshot?.lobby || { slots: [] },
      index: this.index,
      host: this.host,
    };
  }

  renderLobby() {
    const data = this.data();
    const lobby = data.lobby;
    const wrapper = h("div", { class: "screen-stack" });
    const slots = (lobby.slots || []).map((slot, index) =>
      h(
        "div",
        { class: `lobby-slot ${slot.conectado ? "" : "empty"} ${slot.nome ? "" : "vacant"}` },
        h("strong", {}, slot.nome || "Livre"),
        h("span", { class: "muted" }, slot.nome ? CLASSES[slot.class_id]?.name || slot.class_id : "aguardando"),
        h(
          "span",
          { class: slot.pronto ? "ready-yes" : "ready-no" },
          slot.pronto ? "PRONTO" : slot.nome ? "AGUARDANDO" : "-",
        ),
      ),
    );
    wrapper.appendChild(
      panel(
        `Sala ${this.code}`,
        h("p", { class: "muted" }, `Código: ${this.code} · ${lobby.max_players} jogadores · ${data.state.pvp ? "PvP" : "Cooperação"}`),
        h("div", { class: "lobby-grid" }, ...slots),
        h(
          "div",
          { class: "combat-actions" },
          button(
            data.state.players[data.index]?.ready ? "Não estou pronto" : "Estou pronto",
            () => this.toggleReady(),
            { className: "secondary" },
          ),
          data.index === data.host
            ? button("Iniciar partida", () => this.startOnline(), { className: "primary" })
            : null,
          button("Copiar código", () => this.copyCode(), { className: "ghost" }),
        ),
        h("p", { class: "muted" }, "Todos os jogadores conectados precisam ficar prontos."),
      ),
    );
    return wrapper;
  }

  toggleReady() {
    const data = this.data();
    const ready = !data.state.players[data.index]?.ready;
    if (this.localGame) {
      this.localGame.setReady(data.index, ready);
      this.render();
      return;
    }
    this.ws?.send(JSON.stringify({ type: "set_ready", ready }));
  }

  startOnline() {
    this.ws?.send(JSON.stringify({ type: "start_game" }));
  }

  copyCode() {
    navigator.clipboard?.writeText(this.code).then(
      () => toast("Código copiado."),
      () => toast(`Código: ${this.code}`),
    );
  }

  renderGame() {
    const data = this.data();
    const state = data.state;
    const actorIndex = this.localGame ? state.active_index : data.index;
    const actor = state.players[actorIndex];
    const isTurn = this.localGame || actorIndex === data.index;
    const mode = state.pvp ? "PvP" : "Cooperação";
    const wrapper = h("div", { class: "mp-stage" });
    wrapper.appendChild(
      h(
        "section",
        { class: "combat-hud mp-hud" },
        h(
          "div",
          { class: "hud-identity" },
          h("span", { class: "hero-emblem" }, String(actor?.name || "?").slice(0, 1)),
          h(
            "div",
            { class: "hud-hp-wrap" },
            h(
              "div",
              { class: "hud-hp-head" },
              h("strong", { class: "hud-class" }, actor?.name || "Aguardando"),
              h("span", { class: "muted" }, `${CLASSES[actor?.class_id]?.name || actor?.class_id || ""} · ${mode}`),
            ),
            actor ? meter(actor.hp, actor.max_hp, "player-hp") : h("span", { class: "muted" }, "Sem jogador ativo"),
          ),
        ),
        h(
          "div",
          { class: "hud-resources" },
          actor
            ? h(
                "div",
                { class: `energy-orb ${actor.energy <= 0 ? "empty" : ""}`.trim(), title: "Energia" },
                h("strong", {}, actor.energy),
                h("span", {}, ""),
              )
            : null,
          h("span", { class: "gold-badge" }, h("span", { class: "gold-dot" }), h("strong", {}, `Turno ${state.turn || 0}`)),
          h("span", { class: "chip" }, h("span", { class: "chip-label" }, "Sala"), h("strong", {}, this.code || "—")),
        ),
        h(
          "div",
          { class: "hud-actions" },
          h("span", { class: "mp-phase" }, state.status === "draft" ? "Recompensa" : state.status === "finished" ? "Encerrado" : isTurn ? "Sua vez" : "Aguarde sua vez"),
          h(
            "div",
            { class: "hud-buttons" },
            button(this.muted ? "Som: off" : "Som: on", () => {
              this.muted = !this.muted;
              localStorage.setItem("arcane-muted", this.muted ? "on" : "off");
              document.body.classList.toggle("muted-ui", this.muted);
              this.render();
            }, { className: "ghost tiny" }),
            button("Sair", () => this.exit(), { className: "ghost tiny" }),
          ),
        ),
      ),
    );

    const arena = h("section", { class: "combat-arena mp-arena" });
    const playerZone = h("div", { class: "mp-player-zone" });
    playerZone.appendChild(
      h("div", { class: "enemy-zone-head" }, h("h3", {}, "Jogadores"), h("span", { class: "muted" }, state.pvp ? "Clique em um oponente para mirar" : "Equipe")),
    );
    const players = h("div", { class: "mp-players" });
    state.players.forEach((player, index) => {
      players.appendChild(
        h(
          "button",
          {
            class: `mp-player ${index === state.active_index ? "active" : ""} ${
              player.hp <= 0 ? "dead" : ""
            } ${state.pvp && this.selectedTarget === index ? "selected" : ""}`,
            type: "button",
            onClick: () => {
              if (state.pvp) {
                this.selectedTarget = index;
                this.render();
              }
            },
          },
          h("div", { class: "mp-player-head" }, h("strong", {}, player.name), h("span", {}, CLASSES[player.class_id]?.name || player.class_id)),
          meter(player.hp, player.max_hp),
          h("div", { class: "mp-player-stats" }, `Energia ${player.energy} · Escudo ${player.block} · Força ${player.statuses?.forca || 0}`),
          index === state.active_index ? h("span", { class: "turn-tag" }, "TURNO ATUAL") : null,
        ),
      );
    });
    playerZone.appendChild(players);
    arena.appendChild(playerZone);

    const enemyZone = h("div", { class: "enemy-zone" });
    enemyZone.appendChild(
      h("div", { class: "enemy-zone-head" }, h("h3", {}, "Inimigos"), h("span", { class: "muted" }, "Mire antes de atacar")),
    );
    const enemies = h("div", { class: "enemy-row" });
    state.enemies.forEach((enemy, index) => {
      enemies.appendChild(
        h(
          "button",
          {
            class: `enemy ${this.selectedTarget === index ? "selected target" : ""} ${Number(enemy.hp) <= 0 ? "dead" : ""}`.trim(),
            type: "button",
            disabled: Number(enemy.hp) <= 0,
            onClick: () => {
              this.selectedTarget = index;
              this.render();
            },
          },
          h("div", { class: "enemy-topline" }, h("span", { class: "intent-badge" }, h("span", { class: "intent-dot" }), "Ameaça"), h("span", { class: "enemy-tier" }, "INIMIGO")),
          h("div", { class: "enemy-name" }, enemy.name),
          meter(Number(enemy.hp), Number(enemy.max_hp), "enemy-hp"),
          h("div", { class: "enemy-line" }, `Escudo ${enemy.block || 0} · Dano ${enemy.damage || 0}`),
          this.selectedTarget === index ? h("span", { class: "target-mark" }, "ALVO") : null,
        ),
      );
    });
    if (!state.enemies.length) enemies.appendChild(emptyState("Nenhum inimigo."));
    enemyZone.appendChild(enemies);
    arena.appendChild(enemyZone);
    wrapper.appendChild(arena);

    const lower = h("section", { class: "combat-lower mp-lower" });
    lower.appendChild(
      h(
        "div",
        { class: "combat-log-panel" },
        h("div", { class: "band-head" }, h("h3", {}, "Registro"), h("span", { class: "muted" }, `${(state.log || []).length} eventos`)),
        logView([...(state.log || []), ...this.messages], 60),
      ),
    );
    lower.appendChild(
      h(
        "div",
        { class: "combat-controls" },
        h("div", { class: "turn-state" }, h("span", { class: "turn-dot" }), isTurn ? `Sua vez${actor?.name ? ` · ${actor.name}` : ""}` : "Aguarde sua vez"),
        state.pvp ? h("div", { class: "target-state muted" }, "Clique em um jogador para mirar.") : null,
        button("Encerrar turno", () => this.endTurn(), { disabled: !isTurn, className: "primary big" }),
        button(`Ritmo: ${this.rhythmEnabled ? "ON" : "OFF"}`, () => {
          this.rhythmEnabled = !this.rhythmEnabled;
          localStorage.setItem("arcane-rhythm", this.rhythmEnabled ? "on" : "off");
          this.render();
        }, { className: "ghost small", disabled: Boolean(this.pendingRhythm) }),
      ),
    );
    wrapper.appendChild(lower);

    if (state.status === "draft") {
      const options = h("div", { class: "card-choice-row mp-draft" });
      for (const cardId of state.draft_options || []) {
        options.appendChild(
          button(cardLabel(cardId), () => this.chooseDraft(cardId), { className: "secondary" }),
        );
      }
      wrapper.appendChild(
        h("section", { class: "combat-hand mp-draft-band" }, h("div", { class: "hand-head" }, h("h3", {}, "Recompensa")), options),
      );
    } else if (state.status === "finished") {
      wrapper.appendChild(
        h("section", { class: "combat-hand mp-finished" }, panel("Fim", h("p", {}, state.log?.[state.log.length - 1] || "Partida encerrada."))),
      );
    } else {
      const hand = h("div", { class: "hand-row" });
      (actor?.hand || []).forEach((cardId, handIndex) => {
        hand.appendChild(
          button(cardLabel(cardId), () => this.playCard(handIndex), {
            className: "mp-card",
            disabled: !isTurn || (actor?.energy || 0) < 1,
          }),
        );
      });
      wrapper.appendChild(
        h(
          "section",
          { class: "combat-hand mp-hand" },
          h(
            "div",
            { class: "hand-head" },
            h("h3", {}, isTurn ? `Sua vez · ${actor?.name || ""}` : "Aguarde sua vez"),
            h("span", { class: "muted" }, `Mao ${actor?.hand?.length || 0} | Compra ${actor?.draw_pile?.length || 0} | Descarte ${actor?.discard_pile?.length || 0} | 1-9`),
          ),
          hand.childElementCount ? hand : emptyState("Mão vazia."),
        ),
      );
    }
    if (this.pendingRhythm) wrapper.appendChild(this.renderRhythmPrompt());
    return wrapper;
  }

  renderRhythmPrompt() {
    return h("div", { class: "rhythm-overlay", role: "dialog", "aria-label": "Desafio de ritmo" },
      h("div", { class: "rhythm-card" },
        h("div", { class: "eyebrow" }, "Janela de tempo"),
        h("h2", {}, "Acerte o pulso"),
        h("p", { class: "muted" }, "Pressione Espaco, Enter ou o botao quando o pulso chegar na faixa azul."),
        h("div", { class: "rhythm-track", "aria-hidden": "true" },
          h("span", { class: "rhythm-sweet-spot" }), h("span", { class: "rhythm-needle" })),
        button("Golpear no tempo", () => this.resolveRhythm(), { className: "primary big" }),
        h("span", { class: "muted tiny-text" }, "Perfeito: +2 de dano no primeiro golpe. Erro: sem penalidade."),
      ),
    );
  }

  resolveRhythm() {
    if (!this.pendingRhythm) return;
    const { handIndex, startedAt } = this.pendingRhythm;
    const phase = ((performance.now() - startedAt) % 1600) / 1600;
    const success = phase >= 0.43 && phase <= 0.57;
    this.pendingRhythm = null;
    clearTimeout(this.rhythmTimeout);
    clearInterval(this.rhythmInterval);
    if (!success) toast("Fora do ritmo. O golpe ainda causa o dano normal.");
    this.sendPlayCard(handIndex, success ? 1 : 0);
  }

  sendAction(action) {
    if (this.localGame) {
      const data = this.data();
      const response = this.localGame.action({
        ...action,
        player_index: action.player_index ?? data.state.active_index,
      });
      if (Array.isArray(response.messages)) this.messages.push(...response.messages);
      if (response.ok && action.type === "play_card") playUiSound("attack");
      if (!response.ok) toast(response.messages?.[0] || "Ação inválida.", "error");
      this.screen = this.localGame.status === "finished" ? "finished" : "game";
      this.render();
      return;
    }
    this.lastActionType = action.type;
    this.ws?.send(JSON.stringify({ type: "action", action }));
  }

  playCard(handIndex) {
    const data = this.data();
    const state = data.state;
    const actorIndex = this.localGame ? state.active_index : data.index;
    const actor = state.players[actorIndex];
    const cardId = actor?.hand?.[handIndex];
    if (this.pendingRhythm) return;
    if (this.rhythmEnabled && Number(MULTIPLAYER_CARDS[cardId]?.damage || 0) > 0) {
      this.pendingRhythm = { handIndex, startedAt: performance.now() };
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
    this.sendPlayCard(handIndex, 0);
  }

  sendPlayCard(handIndex, rhythmBonus) {
    const data = this.data();
    const state = data.state;
    const actorIndex = this.localGame ? state.active_index : data.index;
    let targetIndex = this.selectedTarget;
    if (state.pvp && (targetIndex === actorIndex || state.players[targetIndex]?.hp <= 0)) {
      const opponent = state.players.findIndex(
        (player, index) => index !== actorIndex && player.hp > 0,
      );
      if (opponent >= 0) targetIndex = opponent;
    }
    this.sendAction({ type: "play_card", hand_index: handIndex, target_index: targetIndex, rhythm_bonus: rhythmBonus });
  }

  endTurn() {
    this.sendAction({ type: "end_turn" });
  }

  chooseDraft(cardId) {
    if (this.localGame) {
      const state = this.localGame.state;
      const playerIndex = state.players.findIndex(
        (player) => player.hp > 0 && !state.drafted[player.name],
      );
      this.sendAction({
        type: "draft",
        card_id: cardId,
        player_index: playerIndex >= 0 ? playerIndex : state.active_index,
      });
      return;
    }
    this.sendAction({ type: "draft", card_id: cardId });
  }

  renderFinished() {
    const data = this.data();
    const last = data.state.log?.[data.state.log.length - 1] || "Partida encerrada.";
    return panel(
      "Partida encerrada",
      h("p", {}, last),
      h("div", { class: "combat-actions" }, button("Voltar ao menu", () => this.exit(), { className: "primary" })),
    );
  }

  exit() {
    document.removeEventListener("keydown", this.keyHandler);
    const socket = this.ws;
    clearTimeout(this.rhythmTimeout);
    clearInterval(this.rhythmInterval);
    this.pendingRhythm = null;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.saveReconnectInfo(null);
    if (socket && socket.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify({ type: "leave_room" }));
      } catch {
        socket.close();
      }
      socket.close();
    }
    this.ws = null;
    this.onExit();
  }
}
