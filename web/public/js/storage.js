import { deserializeState, serializeState } from "../../shared/run.js";
import { defaultMeta, normalizeMeta } from "../../shared/meta.js";

export const SAVE_KEY = "savegame";
export const META_KEY = "meta_save";

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadMeta() {
  return normalizeMeta(read(META_KEY) || defaultMeta());
}

export function saveMeta(meta) {
  write(META_KEY, normalizeMeta(meta));
}

export function hasSave() {
  return Boolean(read(SAVE_KEY));
}

export function loadGame() {
  const data = read(SAVE_KEY);
  if (!data) return null;
  try {
    return deserializeState(data);
  } catch {
    localStorage.removeItem(SAVE_KEY);
    return null;
  }
}

export function saveGame(state) {
  try {
    write(SAVE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

export function exportBackup() {
  return JSON.stringify(
    {
      savegame: read(SAVE_KEY),
      meta_save: loadMeta(),
    },
    null,
    2,
  );
}

export function importBackup(text) {
  const data = JSON.parse(text);
  if (!data || typeof data !== "object") throw new Error("Backup inválido.");
  if (!data.meta_save || typeof data.meta_save !== "object") {
    throw new Error("Backup sem meta_save.");
  }
  const meta = normalizeMeta(data.meta_save);
  if (data.savegame) {
    deserializeState(data.savegame);
    write(SAVE_KEY, data.savegame);
  } else {
    localStorage.removeItem(SAVE_KEY);
  }
  write(META_KEY, meta);
  return { meta, hasSave: Boolean(data.savegame) };
}

export function resetAll() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(META_KEY);
}
