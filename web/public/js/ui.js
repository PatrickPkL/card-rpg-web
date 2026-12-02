import { STATUS_NAMES } from "../../shared/data/potions.js";

let soundContext = null;

export function playUiSound(kind = "card") {
  if (document.body.classList.contains("muted-ui")) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    soundContext ||= new AudioContextClass();
    if (soundContext.state === "suspended") soundContext.resume();
    const now = soundContext.currentTime;
    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();
    const notes = { attack: [190, 92], magic: [440, 660], block: [260, 390], win: [392, 587] };
    const [from, to] = notes[kind] || [320, 460];
    oscillator.type = kind === "attack" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(to, now + (kind === "win" ? 0.24 : 0.11));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "win" ? 0.32 : 0.16));
    oscillator.connect(gain).connect(soundContext.destination);
    oscillator.start(now);
    oscillator.stop(now + (kind === "win" ? 0.34 : 0.18));
  } catch {
    // SFX are decorative and must never interrupt an action.
  }
}

export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class" || key === "className") {
      node.className = value;
    } else if (key === "dataset") {
      for (const [dataKey, dataValue] of Object.entries(value)) {
        node.dataset[dataKey] = String(dataValue);
      }
    } else if (key === "style" && typeof value === "object") {
      Object.assign(node.style, value);
    } else if (key === "onClick") {
      node.addEventListener("click", value);
    } else if (key === "onChange") {
      node.addEventListener("change", value);
    } else if (key === "onInput") {
      node.addEventListener("input", value);
    } else if (key === "text") {
      node.textContent = String(value);
    } else if (key === "html") {
      node.innerHTML = value;
    } else if (key in node && key !== "list" && key !== "form") {
      node[key] = value;
    } else {
      node.setAttribute(key, String(value));
    }
  }
  appendChildren(node, children);
  return node;
}

export function appendChildren(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function button(label, onClick, options = {}) {
  const attrs = {
    class: `btn ${options.className || ""}`.trim(),
    type: "button",
    onClick,
    disabled: Boolean(options.disabled),
    title: options.title || "",
  };
  return h("button", attrs, label);
}

export function chip(label, value, extra = "") {
  return h(
    "span",
    { class: `chip ${extra}`.trim() },
    h("span", { class: "chip-label" }, label),
    h("strong", {}, value),
  );
}

export function meter(current, maximum, className = "") {
  const ratio = maximum > 0 ? Math.max(0, Math.min(1, current / maximum)) : 0;
  const level = ratio > 0.5 ? "high" : ratio > 0.25 ? "medium" : "low";
  return h(
    "div",
    { class: `meter meter-${level} ${className}`.trim() },
    h("div", { class: "meter-fill", style: { width: `${ratio * 100}%` } }),
    h("span", { class: "meter-text" }, `${current} / ${maximum}`),
  );
}

export function panel(title, ...children) {
  const heading =
    title instanceof Node ? title : title ? h("h2", { class: "panel-title" }, title) : null;
  return h("section", { class: "panel" }, heading, ...children);
}

export function normalizeKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function rarityClass(rarity) {
  return `rarity-${normalizeKey(rarity || "comum")}`;
}

export function typeClass(type) {
  return `type-${normalizeKey(type || "habilidade")}`;
}

const TYPE_ICONS = {
  ataque: `<svg viewBox="0 0 48 48" role="img" aria-hidden="true"><path d="M24 4 30 20l-4 16h-4l-4-16z" fill="#e5e7eb" stroke="#7f1d1d" stroke-width="2"/><path d="M12 29h24l-3 5H15z" fill="#fbbf24"/><path d="M22 34h4v9h-4z" fill="#fbbf24"/></svg>`,
  defesa: `<svg viewBox="0 0 48 48" role="img" aria-hidden="true"><path d="M24 4 40 10v13c0 10-7 17-16 21C15 40 8 33 8 23V10z" fill="#93c5fd" stroke="#dbeafe" stroke-width="2"/><path d="M24 12v22M15 24h18" stroke="#1e3a8a" stroke-width="3" stroke-linecap="round"/></svg>`,
  habilidade: `<svg viewBox="0 0 48 48" role="img" aria-hidden="true"><rect x="10" y="9" width="28" height="32" rx="3" fill="#fef3c7" stroke="#b45309" stroke-width="2"/><circle cx="9" cy="8" r="5" fill="#fcd34d" stroke="#b45309"/><circle cx="39" cy="42" r="5" fill="#fcd34d" stroke="#b45309"/><path d="M16 18h16M16 25h12M16 32h16" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  poder: `<svg viewBox="0 0 48 48" role="img" aria-hidden="true"><path d="m24 4 5 13 14 1-11 9 3 14-11-8-11 8 3-14L5 18l14-1z" fill="#fde68a" stroke="#fbbf24" stroke-width="2"/><circle cx="24" cy="24" r="4" fill="#ffffff"/></svg>`,
};

export function cardView(card, options = {}) {
  const classes = [
    "card",
    typeClass(card.ctype),
    rarityClass(card.rarity),
    options.selected ? "selected" : "",
    options.disabled ? "disabled" : "",
    options.compact ? "compact" : "",
    card.upgraded ? "upgraded" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return h(
    "button",
    {
      class: classes,
      type: "button",
      disabled: Boolean(options.disabled),
      onClick: options.onClick,
      title: card.description || "",
      dataset: { type: card.ctype || "habilidade", rarity: card.rarity || "comum" },
    },
    h(
      "div",
      { class: "card-top" },
      h("span", { class: "card-cost" }, card.cost),
      h(
        "span",
        { class: "card-heading" },
        h("span", { class: "card-name" }, `${card.name}${card.upgraded ? "+" : ""}`),
        h("span", { class: "card-type" }, `${card.ctype}${card.target ? ` · ${card.target}` : ""}`),
      ),
    ),
    h("span", {
      class: "card-art",
      html: TYPE_ICONS[normalizeKey(card.ctype)] || TYPE_ICONS.habilidade,
    }),
    h("span", { class: "card-description" }, card.description),
    h(
      "div",
      { class: "card-footer" },
      h("span", { class: "card-type-label" }, card.ctype),
      h("span", { class: "card-rarity-label" }, card.rarity),
      card.exhaust ? h("span", { class: "card-exhaust" }, "exaurir") : null,
    ),
  );
}

const PORTRAIT_ART = {
  dragon: `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M56 84 18 44l12 52-20 12 52-2z" fill="currentColor" opacity=".75"/><path d="m144 84 38-40-12 52 20 12-52-2z" fill="currentColor" opacity=".75"/><path d="M100 28 84 54l16 10 16-10z" fill="#fef3c7" opacity=".9"/><circle cx="100" cy="88" r="34" fill="currentColor"/><path d="M84 84h12M104 84h12" stroke="#0b1020" stroke-width="4" stroke-linecap="round"/></svg>`,
  beast: `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M56 44 40 16l28 16zM144 44l16-28-28 16z" fill="currentColor"/><circle cx="100" cy="84" r="38" fill="currentColor"/><path d="M80 78h10M110 78h10" stroke="#0b1020" stroke-width="4" stroke-linecap="round"/><path d="M88 102q12 10 24 0" stroke="#0b1020" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  knight: `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M66 46h68v44c0 22-16 34-34 40-18-6-34-18-34-40z" fill="#9ca3af" stroke="#e5e7eb" stroke-width="2"/><path d="M78 92h44M100 46v34" stroke="#1f2937" stroke-width="4"/><path d="m82 42 18-20 18 20z" fill="#fbbf24"/></svg>`,
  undead: `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M100 26c-30 0-46 22-46 48 0 18 10 28 18 34v18h56V108c8-6 18-16 18-34 0-26-16-48-46-48z" fill="#e5e7eb"/><circle cx="82" cy="78" r="10" fill="#111827"/><circle cx="118" cy="78" r="10" fill="#111827"/><path d="M94 108h12v14H94z" fill="#111827"/></svg>`,
  slime: `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M42 112c0-32 20-64 58-64s58 32 58 64c0 12-10 20-24 20H66c-14 0-24-8-24-20z" fill="currentColor" stroke="#d1fae5" stroke-width="2"/><circle cx="78" cy="84" r="6" fill="#0b1020"/><circle cx="122" cy="84" r="6" fill="#0b1020"/></svg>`,
  demon: `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M60 40 38 10l14 36M140 40l22-30-14 36" fill="currentColor"/><circle cx="100" cy="86" r="38" fill="currentColor"/><path d="M78 78l14 8-14 8M122 78l-14 8 14 8" fill="#fca5a5"/><path d="M88 108q12 8 24 0" stroke="#0b1020" stroke-width="3" fill="none"/></svg>`,
  spider: `<svg viewBox="0 0 200 150" aria-hidden="true"><g stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M70 70 28 50M68 84 20 84M70 98 30 116M130 70l42-20M132 84h48M130 98l40 18"/></g><circle cx="100" cy="86" r="34" fill="currentColor"/><circle cx="88" cy="80" r="6" fill="#111827"/><circle cx="112" cy="80" r="6" fill="#111827"/></svg>`,
  default: `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M100 24 148 50v34c0 28-20 44-48 54-28-10-48-26-48-54V50z" fill="currentColor" opacity=".9"/><path d="M100 44 130 60v22c0 18-12 30-30 38-18-8-30-20-30-38V60z" fill="#0b1020" opacity=".35"/><path d="M84 82h10M106 82h10" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/></svg>`,
};

export function portraitMarkup(kind) {
  return `<span class="portrait-halo"></span>${PORTRAIT_ART[kind] || PORTRAIT_ART.default}`;
}

export function portraitKind(enemyOrId) {
  const id = String(enemyOrId?.id || enemyOrId?.name || enemyOrId || "").toLowerCase();
  if (/dragao|quimera|hidra|wyvern/.test(id)) return "dragon";
  if (/morcego|harpia|aranha|lobo|rato|fera/.test(id)) return "spider";
  if (/cavaleiro|golem|rei|guardiao|campeao|carrasco/.test(id)) return "knight";
  if (/slime/.test(id)) return "slime";
  if (/esqueleto|lich|necromante|wight|alma|morte|abissal|sombra/.test(id)) return "undead";
  if (/demonio|diabo|infernal|abismo/.test(id)) return "demon";
  if (/goblin|orc|ogro|bandido|mercenario|assassino/.test(id)) return "beast";
  return "default";
}

function statusTags(statuses, limit = 6) {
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

export function enemyView(enemy, options = {}) {
  const alive = enemy.alive ?? Number(enemy.hp) > 0;
  const intent = enemy.current_intent || {};
  const intentType = normalizeKey(intent.type || (enemy.intentText?.().match(/dano/i) ? "attack" : "special"));
  const intentValue = intent.value ?? intent.damage ?? intent.amount ?? "";
  const kind = portraitKind(enemy);
  const classes = [
    "enemy",
    options.elite ? "elite" : "",
    enemy.is_boss ? "boss" : "",
    enemy.phase2 ? "phase2" : "",
    options.selected ? "selected target" : "",
    alive ? "" : "dead",
  ]
    .filter(Boolean)
    .join(" ");
  const tier = enemy.phase2 ? "FASE 2" : enemy.is_boss ? "CHEFE" : options.elite ? "ELITE" : "INIMIGO";
  return h(
    "button",
    {
      class: classes,
      type: "button",
      disabled: !alive,
      onClick: options.onClick,
      dataset: { archetype: kind },
    },
    h(
      "div",
      { class: "enemy-topline" },
      h("span", { class: `intent-badge intent-${intentType}` }, h("span", { class: "intent-dot" }), "Intenção"),
      h("span", { class: "enemy-tier" }, tier),
    ),
    h("div", {
      class: `portrait enemy-portrait portrait-${kind}`,
      html: `<span class="portrait-halo"></span>${PORTRAIT_ART[kind] || PORTRAIT_ART.default}<span class="portrait-initial">${String(enemy.name || "?").slice(0, 1)}</span>`,
    }),
    h("div", { class: "enemy-name" }, enemy.name),
    meter(Number(enemy.hp), Number(enemy.max_hp), "enemy-hp"),
    h(
      "div",
      { class: "enemy-meta" },
      h("span", { class: "shield-badge" }, h("span", { class: "shield-dot" }), "Escudo ", h("strong", {}, Number(enemy.block) || enemy.block?.() || 0)),
      ...statusTags(enemy.statuses, 5),
    ),
    h(
      "div",
      { class: "enemy-intent" },
      h("span", { class: "intent-label" }, "Vai fazer"),
      h("strong", {}, enemy.intentText?.() || intent.text || "…"),
      intentValue !== "" ? h("span", { class: "intent-value" }, intentValue) : null,
    ),
    options.selected ? h("span", { class: "target-mark" }, "ALVO") : null,
  );
}

function logLineClass(line) {
  const text = normalizeKey(line);
  if (/derrot|vitoria|chefe|fase-2|fase2/.test(text)) return "log-victory";
  if (/turno|proximo-jogador|passar/.test(text)) return "log-turn";
  if (/dano|dano|sofre|recebe|acerta|ataca|perde/.test(text)) return "log-damage";
  if (/escudo|bloque|barreira|protege/.test(text)) return "log-block";
  if (/cura|recupera|regenera|restaura/.test(text)) return "log-heal";
  if (/veneno|envenen|fraqueza|vulneravel/.test(text)) return "log-poison";
  if (/forca|foco|almas|espiritos|recompensa|ouro|reliquia|arma|carta/.test(text)) return "log-buff";
  return "";
}

export function logView(lines, limit = 40) {
  const list = (lines || []).slice(-limit);
  const el = h(
    "div",
    { class: "log" },
    ...(list.length
      ? list.map((line) => h("div", { class: `log-line ${logLineClass(line)}`.trim() }, line))
      : [h("div", { class: "log-line muted" }, "O diário está vazio.")]),
  );
  const scroll = () => {
    if (el.isConnected) el.scrollTop = el.scrollHeight;
  };
  queueMicrotask(scroll);
  requestAnimationFrame(scroll);
  return el;
}

export function toast(message, type = "info") {
  let host = document.getElementById("toast");
  if (!host) {
    host = h("div", { id: "toast" });
    document.body.appendChild(host);
  }
  const item = h("div", { class: `toast-item ${type}` }, message);
  host.appendChild(item);
  setTimeout(() => item.remove(), 3600);
}

export function modal(title, content, options = {}) {
  const overlay = h("div", { class: "modal-overlay" });
  const close = () => overlay.remove();
  const box = h(
    "div",
    { class: "modal" },
    h(
      "div",
      { class: "modal-head" },
      h("h2", {}, title),
      button("Fechar", close, { className: "ghost small" }),
    ),
    h("div", { class: "modal-body" }, content),
    options.actions ? h("div", { class: "modal-actions" }, ...options.actions) : null,
  );
  overlay.appendChild(box);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  document.body.appendChild(overlay);
  return { overlay, close };
}

export function confirmAction(message, onConfirm) {
  modal(
    "Confirmar",
    h("p", {}, message),
    {
      actions: [
        button("Cancelar", () => document.querySelector(".modal-overlay")?.remove(), {
          className: "ghost",
        }),
        button("Confirmar", () => {
          document.querySelector(".modal-overlay")?.remove();
          onConfirm();
        }, { className: "danger" }),
      ],
    },
  );
}

export function statLine(label, value, className = "") {
  return h(
    "div",
    { class: `stat-line ${className}`.trim() },
    h("span", {}, label),
    h("strong", {}, value),
  );
}

export function emptyState(text) {
  return h("div", { class: "empty-state" }, text);
}
