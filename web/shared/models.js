import { CARDS } from "./data/cards.js";
import { WEAPONS, DROP_WEIGHTS } from "./data/weapons.js";
import { STATUS_NAMES } from "./data/potions.js";

export function clone(value) {
  return value == null ? value : structuredClone(value);
}

export function makeCard(cardId, upgraded = false) {
  const template = CARDS[cardId];
  if (!template) throw new Error(`Carta desconhecida: ${cardId}`);
  const data = clone(template);
  if (upgraded && data.upgrade) {
    const upgrade = data.upgrade;
    delete data.upgrade;
    for (const [key, value] of Object.entries(upgrade)) {
      if (key === "effects") data.effects = clone(value);
      else if (key === "add_effects") data.effects = [...(data.effects || []), ...clone(value)];
      else data[key] = clone(value);
    }
    data.upgraded = true;
  } else {
    delete data.upgrade;
    data.upgraded = Boolean(upgraded);
  }
  if (data.exhaust === undefined) data.exhaust = false;
  data.effects ||= [];
  return data;
}

export function canPlay(card, energy) {
  return energy >= card.cost;
}

export class Combatant {
  constructor({ name, maxHp, max_hp, hp, statuses = {} }) {
    this.name = name;
    this.max_hp = Number(maxHp ?? max_hp ?? hp ?? 0);
    this.hp = Number(hp ?? this.max_hp);
    this.statuses = { ...statuses };
  }

  get alive() {
    return this.hp > 0;
  }

  getStatus(key) {
    return Number(this.statuses[key] || 0);
  }

  addStatus(key, amount) {
    if (!amount) return;
    this.statuses[key] = this.getStatus(key) + amount;
    if (this.statuses[key] === 0) delete this.statuses[key];
  }

  setStatus(key, amount) {
    if (amount <= 0) delete this.statuses[key];
    else this.statuses[key] = amount;
  }

  block() {
    return this.getStatus("escudo");
  }

  gainBlock(amount) {
    if (amount <= 0) return 0;
    this.addStatus("escudo", amount);
    return amount;
  }

  takeDamage(amount, ignoreVulnerable = false) {
    if (amount <= 0 || !this.alive) return 0;
    let damage = amount;
    if (!ignoreVulnerable && this.getStatus("vulneravel") > 0) {
      damage = Math.floor((damage * 3) / 2);
    }
    const absorbed = Math.min(this.block(), damage);
    if (absorbed) this.addStatus("escudo", -absorbed);
    const dealt = damage - absorbed;
    if (dealt > 0) {
      this.hp = Math.max(0, this.hp - dealt);
      this.onHpLost(dealt);
    }
    return dealt;
  }

  loseHp(amount) {
    if (amount <= 0 || !this.alive) return 0;
    const lost = Math.min(amount, this.hp);
    this.hp -= lost;
    this.onHpLost(lost);
    return lost;
  }

  onHpLost() {}

  heal(amount) {
    if (amount <= 0 || !this.alive) return 0;
    const before = this.hp;
    this.hp = Math.min(this.max_hp, this.hp + amount);
    return this.hp - before;
  }
}

export class Player extends Combatant {
  constructor(options) {
    super(options);
    this.energy = Number(options.energy ?? 3);
    this.max_energy = Number(options.max_energy ?? 3);
    this.gold = Number(options.gold ?? 50);
    this.deck = options.deck || [];
    this.draw_pile = options.draw_pile || [];
    this.hand = options.hand || [];
    this.discard_pile = options.discard_pile || [];
    this.exhaust_pile = options.exhaust_pile || [];
    this.relics = options.relics || [];
    this.char_class = options.char_class || "";
    this.class_id = options.class_id || "";
    this.draw_per_turn = Number(options.draw_per_turn ?? 5);
    this.equipped_weapon = options.equipped_weapon || null;
    this.weapons = options.weapons || [];
    this.potions = options.potions || [];
  }

  onHpLost(amount) {
    if (this.relics.includes("sangue_berserker") && amount > 0) {
      this.addStatus("forca", 1);
    }
  }

  resetForCombat(rng) {
    this.statuses = Object.fromEntries(
      Object.entries(this.statuses).filter(([key]) => key === "forca_perm"),
    );
    if (this.statuses.forca_perm) {
      this.statuses.forca = (this.statuses.forca || 0) + this.statuses.forca_perm;
      delete this.statuses.forca_perm;
    }
    this.draw_pile = this.deck.map((card) => makeCard(card.id, card.upgraded));
    rng.shuffle(this.draw_pile);
    this.hand = [];
    this.discard_pile = [];
    this.exhaust_pile = [];
    this.energy = this.max_energy;
  }

  draw(count, rng) {
    const drawn = [];
    for (let index = 0; index < count; index += 1) {
      if (!this.draw_pile.length) {
        if (!this.discard_pile.length) break;
        this.draw_pile = this.discard_pile;
        this.discard_pile = [];
        rng.shuffle(this.draw_pile);
      }
      if (this.draw_pile.length) {
        const card = this.draw_pile.pop();
        this.hand.push(card);
        drawn.push(card);
      }
    }
    return drawn;
  }

  startTurn(rng) {
    this.setStatus("escudo", 0);
    this.energy = this.max_energy;
    this.draw(this.draw_per_turn, rng);
  }

  endTurn() {
    while (this.hand.length) this.discard_pile.push(this.hand.pop());
  }
}

export class Enemy extends Combatant {
  constructor(options) {
    super(options);
    this.id = options.id || "";
    this.intents = options.intents || [];
    this.intent_index = Number(options.intent_index || 0);
    this.current_intent = options.current_intent || null;
    this.gold_reward = Number(options.gold_reward || 0);
    this.act = Number(options.act || 1);
    this.is_boss = Boolean(options.is_boss);
    this.phase2 = Boolean(options.phase2);
    this.phase2_trigger = Number(options.phase2_trigger ?? 0.5);
    this.phase2_intents = options.phase2_intents || [];
    this.phase2_name = options.phase2_name || "";
    this.phase2_text = options.phase2_text || "";
  }

  checkPhase2(log = null) {
    if (this.phase2 || !this.is_boss || !this.alive) return false;
    if (this.hp > this.max_hp * this.phase2_trigger) return false;
    this.phase2 = true;
    if (this.phase2_name) this.name = this.phase2_name;
    if (this.phase2_intents.length) this.intents = clone(this.phase2_intents);
    const message = this.phase2_text || `${this.name} entra na Fase 2!`;
    if (log) log.push(message);
    return true;
  }

  chooseIntent(rng) {
    const intents = this.phase2 && this.phase2_intents.length ? this.phase2_intents : this.intents;
    if (!intents.length) {
      this.current_intent = { type: "defend", value: 5, text: "defende 5" };
      return this.current_intent;
    }
    this.current_intent = clone(rng.choice(intents));
    return this.current_intent;
  }

  intentText() {
    if (!this.current_intent) return "...";
    return this.current_intent.text || this.current_intent.type || "?";
  }
}

export function makeEnemy(template, rng, hpScale = 1) {
  const hp = Math.trunc(Number(template.max_hp) * hpScale);
  return new Enemy({
    name: template.name,
    max_hp: hp,
    hp,
    id: template.id || template.name,
    intents: clone(template.intents || []),
    gold_reward: Math.trunc(Number(template.gold || 10) * (1 + (hpScale - 1) * 0.3)),
    act: template.act || 1,
    is_boss: Boolean(template.boss),
    phase2_intents: clone(template.phase2_intents || []),
    phase2_name: template.phase2_name || "",
    phase2_text: template.phase2_text || "",
    phase2_trigger: Number(template.phase2_trigger ?? 0.5),
  });
}

export function weaponBonus(weapon, key, fallback = 0) {
  return weapon?.bonuses?.[key] ?? fallback;
}

export function weaponPrice(weapon) {
  const base = { comum: 90, incomum: 140, rara: 220, lendaria: 350 }[weapon.rarity] || 90;
  return base + 40 * Number(weapon.upgrade_level || 0);
}

export function weaponSalvage(weapon) {
  const base = { comum: 15, incomum: 25, rara: 35, lendaria: 50 }[weapon.rarity] || 15;
  return base + 10 * Number(weapon.upgrade_level || 0);
}

export function upgradeWeapon(weapon) {
  const result = clone(weapon);
  if (Number(result.upgrade_level || 0) >= 3) return result;
  result.upgrade_level = Number(result.upgrade_level || 0) + 1;
  result.bonuses ||= {};
  for (const key of [
    "attack_bonus",
    "block_bonus",
    "start_energy",
    "poison_on_first_hit",
    "lifesteal_on_kill",
    "souls_on_kill",
    "spirits_on_start",
    "spirit_bonus",
    "souls_on_start",
  ]) {
    if (typeof result.bonuses[key] === "number") result.bonuses[key] += 1;
  }
  if (typeof result.bonuses.crit_chance === "number") {
    result.bonuses.crit_chance = Math.round((result.bonuses.crit_chance + 0.05) * 100) / 100;
  }
  return result;
}

export function createWeapon(weaponId, upgradeLevel = 0) {
  const base = WEAPONS[weaponId];
  if (!base) return null;
  let result = clone(base);
  result.upgrade_level = 0;
  const level = Math.max(0, Math.min(3, Number(upgradeLevel) || 0));
  for (let index = 0; index < level; index += 1) result = upgradeWeapon(result);
  return result;
}

export function randomWeaponDrop(rng, rarity = null, act = 1) {
  let pool = Object.values(WEAPONS).filter((weapon) => Number(weapon.min_act || 1) <= act);
  if (rarity) pool = pool.filter((weapon) => weapon.rarity === rarity);
  if (!pool.length) return null;
  if (rarity) return clone(rng.choice(pool));
  return clone(rng.choices(pool, pool.map((weapon) => DROP_WEIGHTS[weapon.rarity] || 0), 1)[0]);
}

export function weaponsForClass(classId) {
  return Object.values(WEAPONS)
    .filter((weapon) => ["neutra", classId].includes(weapon.class_affinity))
    .map((weapon) => clone(weapon));
}

export function statusText(statuses) {
  return Object.entries(statuses || {})
    .filter(([, value]) => Number(value))
    .map(([key, value]) => `${STATUS_NAMES[key] || key} ${value}`)
    .join(" | ");
}

export function weaponShort(weapon) {
  if (!weapon) return "-";
  const level = weapon.upgrade_level ? ` +${weapon.upgrade_level}` : "";
  return `${weapon.name}${level} (${weapon.rarity})`;
}

export function cardShort(card) {
  const level = card.upgraded ? "+" : "";
  return `[${card.cost}] ${card.name}${level} (${card.ctype}) - ${card.description}`;
}
