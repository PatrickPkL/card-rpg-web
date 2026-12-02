import { UPGRADE_COSTS } from "./data/classes.js";

export function defaultMeta() {
  return {
    runs: 0,
    wins: 0,
    kills: 0,
    weapons_found: 0,
    essence: 0,
    upgrades: {},
    unlocked_legendary: false,
    best_endless_act: 0,
  };
}

export function normalizeMeta(data) {
  const source = data && typeof data === "object" ? data : {};
  const upgrades = {};
  for (const [key, value] of Object.entries(source.upgrades || {})) {
    upgrades[String(key)] = Math.trunc(Number(value) || 0);
  }
  return {
    runs: Math.trunc(Number(source.runs) || 0),
    wins: Math.trunc(Number(source.wins) || 0),
    kills: Math.trunc(Number(source.kills) || 0),
    weapons_found: Math.trunc(Number(source.weapons_found) || 0),
    essence: Math.trunc(Number(source.essence) || 0),
    upgrades,
    unlocked_legendary: Boolean(source.unlocked_legendary),
    best_endless_act: Math.max(0, Math.trunc(Number(source.best_endless_act) || 0)),
  };
}

export function recordEndlessAct(meta, act) {
  const value = Math.max(0, Math.trunc(Number(act) || 0));
  if (value <= meta.best_endless_act) return false;
  meta.best_endless_act = value;
  return true;
}

export function upgradeCost(meta, key) {
  if (!(key in UPGRADE_COSTS)) return 0;
  return UPGRADE_COSTS[key] + 15 * (meta.upgrades[key] || 0);
}

export function canUpgrade(meta, key) {
  const cost = upgradeCost(meta, key);
  return cost > 0 && meta.essence >= cost;
}

export function applyUpgrade(meta, key) {
  if (!canUpgrade(meta, key)) return false;
  meta.essence -= upgradeCost(meta, key);
  meta.upgrades[key] = (meta.upgrades[key] || 0) + 1;
  if (key === "lendaria" || meta.essence >= 60) meta.unlocked_legendary = true;
  return true;
}

export function awardMeta(meta, outcome, kills = 0, weaponsFound = 0) {
  meta.runs += 1;
  if (outcome === "won") {
    meta.wins += 1;
    meta.essence += 5;
  } else if (outcome === "dead") {
    meta.essence += 2;
  } else if (outcome === "quit") {
    meta.essence += 1;
  }
  meta.kills += Math.trunc(Number(kills) || 0);
  meta.weapons_found += Math.trunc(Number(weaponsFound) || 0);
  if (meta.essence >= 60 || (meta.upgrades.lendaria || 0) > 0) meta.unlocked_legendary = true;
  return meta;
}
