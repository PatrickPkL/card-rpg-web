import assert from "node:assert/strict";
import { CLASSES, START_WEAPONS } from "../shared/data/classes.js";
import { CARDS, CLASS_POOLS } from "../shared/data/cards.js";
import { WEAPONS } from "../shared/data/weapons.js";
import { POTIONS } from "../shared/data/potions.js";
import { RELICS, RELIC_POOL } from "../shared/data/relics.js";
import { ENEMIES, ACT_POOLS } from "../shared/data/enemies.js";
import { EVENTS } from "../shared/data/events.js";
import {
  MAX_ACT,
  FINAL_BOSS_ID,
  BOSS_LEGENDARY,
} from "../shared/data/acts.js";
import {
  beginCombat,
  createEndlessRun,
  createRun,
  deserializeState,
  endPlayerTurnPre,
  enterEndlessMode,
  resolveCardPlay,
  runEnemyPhase,
  serializeState,
} from "../shared/run.js";
import { createLocalGame, loopbackTest, MULTIPLAYER_DECK_IDS } from "../shared/multiplayer.js";
import { defaultMeta } from "../shared/meta.js";
import { makeCard } from "../shared/models.js";

assert.equal(Object.keys(CARDS).length, 105, "105 cartas");
assert.equal(Object.keys(CLASS_POOLS).length, 6, "6 pools de classe");
assert.equal(Object.keys(CLASSES).length, 6, "6 classes");
assert.equal(Object.keys(WEAPONS).length, 26, "26 armas");
assert.equal(Object.keys(ENEMIES).length, 46, "46 inimigos");
assert.equal(Object.keys(RELICS).length, 20, "20 relíquias");
assert.equal(EVENTS.length, 16, "16 eventos");
assert.equal(MAX_ACT, 5, "5 atos");
assert.equal(FINAL_BOSS_ID, "deusa_morte", "chefe final");

for (const [id, card] of Object.entries(CARDS)) {
  assert.ok(card.upgrade, `${id} possui upgrade`);
  assert.ok(Array.isArray(card.effects), `${id} possui efeitos`);
  const upgraded = makeCard(id, true);
  assert.equal(upgraded.upgraded, true, `${id} cria versão aprimorada`);
}

for (const [classId, pool] of Object.entries(CLASS_POOLS)) {
  assert.ok(CLASSES[classId], `pool de ${classId} existe`);
  for (const cardId of pool) assert.ok(CARDS[cardId], `${cardId} existe no pool ${classId}`);
}

for (const [classId, definition] of Object.entries(CLASSES)) {
  assert.ok(definition.start_deck.length > 0, `${classId} tem deck inicial`);
  for (const cardId of definition.start_deck) assert.ok(CARDS[cardId], `${cardId} do deck existe`);
  assert.ok(START_WEAPONS[classId], `${classId} tem arma inicial`);
  assert.ok(WEAPONS[START_WEAPONS[classId]], `arma inicial de ${classId} existe`);
}

for (const weapon of Object.values(WEAPONS)) {
  assert.ok(["comum", "incomum", "rara", "lendaria"].includes(weapon.rarity), "raridade válida");
}

for (const [enemyId, enemy] of Object.entries(ENEMIES)) {
  assert.ok(Array.isArray(enemy.intents) && enemy.intents.length, `${enemyId} tem intenções`);
  if (enemy.boss) {
    assert.ok(enemy.phase2_intents?.length, `${enemyId} tem Fase 2`);
  }
}

for (const act of [1, 2, 3, 4, 5]) {
  assert.ok(ACT_POOLS[act], `pool do ato ${act}`);
  for (const kind of ["normal", "elite", "boss"]) {
    for (const enemyId of ACT_POOLS[act][kind]) {
      assert.ok(ENEMIES[enemyId], `${enemyId} existe no ato ${act}`);
    }
  }
}

for (const [enemyId, weaponId] of Object.entries(BOSS_LEGENDARY)) {
  assert.ok(ENEMIES[enemyId], `${enemyId} do BOSS_LEGENDARY existe`);
  assert.ok(WEAPONS[weaponId], `${weaponId} do BOSS_LEGENDARY existe`);
}

assert.ok(Object.keys(POTIONS).length >= 5, "poções disponíveis");
assert.ok(RELIC_POOL.length >= 10, "pool de relíquias");

for (const classId of Object.keys(CLASSES)) {
  const state = createRun(classId, { seed: 1234, meta: defaultMeta() });
  assert.equal(state.act, 1);
  assert.equal(state.player.char_class, CLASSES[classId].name);
  assert.ok(state.player.deck.length > 0);
  const setup = beginCombat(state, "normal");
  assert.ok(setup.enemies.length >= 1);
  for (let turn = 0; turn < 80 && setup.enemies.some((enemy) => enemy.alive); turn += 1) {
    while (state.player.energy > 0 && state.player.hand.length) {
      const index = state.player.hand.findIndex((card) => card.cost <= state.player.energy);
      if (index < 0) break;
      const target = setup.enemies.find((enemy) => enemy.alive);
      const response = resolveCardPlay(state, setup, index, target);
      if (!response.ok) break;
    }
    const pre = endPlayerTurnPre(state, setup);
    if (!pre.ok) break;
    const phase = runEnemyPhase(state, setup);
    if (!phase.ok) break;
  }
  const data = serializeState(state);
  const loaded = deserializeState(data);
  assert.equal(loaded.player.hp, state.player.hp);
  assert.equal(loaded.player.deck.length, state.player.deck.length);
  assert.equal(loaded.layers.length, state.layers.length);
}

const endless = createRun("mago", { seed: 99 });
const endlessResult = enterEndlessMode(endless);
assert.equal(endlessResult.ok, true);
assert.equal(endless.act, 6);

const directEndless = createEndlessRun({ classId: "ladino", seed: 5 });
assert.equal(directEndless.act, 6);
assert.equal(directEndless.endless, true);

const rhythmRun = createRun("guerreiro", { seed: 44 });
const rhythmCombat = beginCombat(rhythmRun, "normal");
rhythmRun.player.hand = [makeCard("golpe")];
const rhythmTarget = rhythmCombat.enemies.find((enemy) => enemy.alive);
const rhythmHp = rhythmTarget.hp;
const rhythmBase = CARDS.golpe.effects.find((effect) => effect.type === "damage").value;
const rhythmResult = resolveCardPlay(rhythmRun, rhythmCombat, 0, rhythmTarget, 1);
assert.equal(rhythmResult.ok, true);
assert.ok(rhythmTarget.hp <= rhythmHp - rhythmBase - 2, "timed hit adds its one-hit damage bonus");
assert.ok(rhythmResult.messages.some((message) => message.includes("Ritmo perfeito")));
assert.equal("rhythm_damage_bonus" in rhythmRun.player, false, "rhythm bonus never persists between cards");

const local = createLocalGame(["A", "B"], ["guerreiro", "mago"], false, 7);
const [mpA, mpB] = local.state.players;
assert.notEqual(mpA.hand, mpB.hand, "players have independent hands");
assert.notEqual(mpA.draw_pile, mpB.draw_pile, "players have independent draw piles");
assert.equal(mpA.hand.length, 3, "active player starts with three cards");
assert.equal(mpB.hand.length, 0, "inactive player draws on their turn");
assert.notEqual(mpA.hand.join(","), MULTIPLAYER_DECK_IDS.slice(0, 3).join(","), "opening hand is shuffled");
assert.equal(local.action({ type: "play_card", player_index: 0, hand_index: 0, target_index: 0 }).ok, true);
assert.equal(local.action({ type: "end_turn", player_index: 0 }).ok, true);
assert.equal(local.state.players[1].hand.length, 3, "next player draws a fresh hand");
assert.equal(local.action({ type: "play_card", player_index: 1, hand_index: 0, target_index: 0 }).ok, true);
assert.equal(local.state.players[1].discard_pile.length, 1, "played cards enter the player's discard pile");
assert.ok(loopbackTest());

const cycling = createLocalGame(["C", "D"], ["guerreiro", "guardiao"], false, 17);
cycling.state.enemies.forEach((enemy) => { enemy.hp = 9999; enemy.max_hp = 9999; });
for (let round = 0; round < 4; round += 1) {
  const active = cycling.state.active_index;
  while (cycling.active.hand.length && cycling.active.energy > 0) {
    assert.equal(cycling.playCard(active, 0, 0).ok, true);
  }
  assert.equal(cycling.endTurn(active).ok, true);
}
assert.equal(cycling.state.players[0].hand.length, 3, "discard pile reshuffles when draw pile empties");

const support = createLocalGame(["E", "F"], ["mago", "ladino"], false, 19);
const ally = support.state.players[1];
ally.hp -= 10;
support.active.hand = ["pulso_restaurador", "escudo_compartilhado"];
assert.equal(support.playCard(0, 0).ok, true, "co-op card heals an ally");
assert.equal(ally.hp, ally.max_hp - 6, "team healing restores up to 4 HP");
assert.equal(support.playCard(0, 0).ok, true, "co-op card protects an ally");
assert.equal(ally.block, 7, "team shield applies to ally");

const rhythmMp = createLocalGame(["G", "H"], ["ladino", "mago"], false, 23);
const rhythmEnemy = rhythmMp.state.enemies[0];
rhythmEnemy.hp = 9999;
rhythmEnemy.max_hp = 9999;
rhythmMp.active.hand = ["golpe_duplo"];
const rhythmMpHp = rhythmEnemy.hp;
assert.equal(rhythmMp.playCard(0, 0, 0, false, 1).ok, true);
assert.equal(rhythmEnemy.hp, rhythmMpHp - (7 * 2 + 2), "multiplayer rhythm rewards only the first hit");

console.log("Paridade e smoke tests: OK");
