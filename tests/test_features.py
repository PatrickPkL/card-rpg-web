import os
import random
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from cards.effects import (
    _on_enemy_killed,
    apply_effect,
    apply_enemy_intent,
    tick_statuses_end_enemy,
    tick_statuses_end_player,
)
from cards.library import CARDS, CLASS_POOLS, create_card, get_reward_choices
from entities.classes import CLASSES
from entities.combatant import Enemy
from entities.weapons import WEAPONS, Weapon, random_weapon_drop
from game import content, mapgen, save, services
from game.meta import MetaState
from game.multiplayer import MultiplayerGame, loopback_test


def make_enemy(name="Alvo", hp=100):
    return Enemy(name=name, max_hp=hp, hp=hp, id="teste")


class FeatureTests(unittest.TestCase):
    def test_weapons_catalog_and_starting_equipment(self):
        self.assertEqual(len(WEAPONS), 26)
        state = services.create_run("mago", seed=1)
        self.assertIsNotNone(state.player.equipped_weapon)
        self.assertEqual(state.player.equipped_weapon.id, "cajado_aprendiz")
        self.assertTrue(any(card.id == "faisca" for card in state.player.deck))
        self.assertEqual(services.new_player("necromante").equipped_weapon.id, "bastao_necromante")
        self.assertEqual(services.new_player("invocador").equipped_weapon.id, "cajado_invocador")

    def test_bug01_pending_curse_applies_after_combat_reset(self):
        state = services.create_run("guerreiro", seed=2)
        state.pending_curse_vuln = 2
        state.player.add_status("vulneravel", 1)
        setup = services.begin_combat(state, "normal")
        self.assertEqual(state.player.get_status("vulneravel"), 2)
        self.assertEqual(state.pending_curse_vuln, 0)
        self.assertTrue(setup.enemies)

    def test_bug02_enemy_block_clears_before_intent(self):
        enemy = make_enemy()
        enemy.add_status("escudo", 12)
        log = []
        tick_statuses_end_enemy(enemy, log)
        self.assertEqual(enemy.get_status("escudo"), 0)

    def test_bug03_leque_facas_hits_all_twice(self):
        state = services.create_run("ladino", seed=3)
        p = state.player
        p.equipped_weapon = None
        targets = [make_enemy("A", 100), make_enemy("B", 100)]
        card = create_card("leque_facas")
        p.energy = 10
        p.energy -= card.cost
        p.hand.append(card)
        log = []
        setup = services.CombatSetup(enemies=targets, log=log)
        result = services.resolve_card_play(state, setup, 0, None)
        self.assertTrue(result.ok)
        self.assertEqual([target.hp for target in targets], [92, 92])
        upgraded = create_card("leque_facas", upgraded=True)
        targets[0].hp = targets[1].hp = 100
        for effect in upgraded.effects:
            apply_effect(effect, p, targets, None, state.rng, log)
        self.assertEqual([target.hp for target in targets], [84, 84])

    def test_bug06_sangue_berserker_grants_strength(self):
        player = services.new_player("guerreiro")
        player.relics.append("sangue_berserker")
        before = player.get_status("forca")
        lost = player.lose_hp(7)
        self.assertEqual(lost, 7)
        self.assertEqual(player.get_status("forca"), before + 1)
        player.add_status("vulneravel", 1)
        before = player.get_status("forca")
        player.take_damage(6)
        self.assertEqual(player.get_status("forca"), before + 1)

    def test_bug04_vulnerable_bonus_does_not_double_apply(self):
        player = services.new_player("guerreiro")
        enemy = make_enemy(hp=100)
        enemy.add_status("vulneravel", 2)
        log = []
        apply_effect({"type": "if_target_vulnerable_bonus", "value": 5, "bonus": 4}, player, [enemy], enemy, random.Random(1), log)
        self.assertEqual(enemy.hp, 91)

    def test_bug05_lose_hp_can_reach_zero(self):
        player = services.new_player("guerreiro")
        player.lose_hp(player.hp)
        self.assertFalse(player.alive)
        self.assertEqual(player.hp, 0)

    def test_save_v2_atomic_and_legacy_load(self):
        state = services.create_run("guardiao", seed=4)
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "save.json")
            self.assertTrue(save.save_game(services.serialize_state(state), path))
            data = save.load_game(path)
            self.assertEqual(data["version"], 2)
            self.assertFalse(os.path.exists(path + ".tmp"))
            restored = services.deserialize_state(data)
            self.assertEqual(restored.player.char_class, state.player.char_class)
            self.assertEqual(restored.player.equipped_weapon.id, state.player.equipped_weapon.id)
            legacy = {"player": {"name": "Velho", "max_hp": 50, "hp": 50, "gold": 10, "deck": []}, "layers": []}
            self.assertTrue(services.deserialize_state(legacy).player.alive)

    def test_weapon_actions_potions_and_meta(self):
        state = services.create_run("ladino", seed=5)
        weapon = Weapon.from_dict(WEAPONS["adaga_envenenada"].to_dict())
        result = services.resolve_weapon_choice(state, weapon, "equipar")
        self.assertTrue(result.ok)
        self.assertEqual(state.player.equipped_weapon.id, "adaga_envenenada")
        self.assertTrue(services.grant_potion(state, "pocao_energia").ok)
        old_energy = state.player.energy
        self.assertTrue(services.use_potion(state, 0).ok)
        self.assertEqual(state.player.energy, old_energy + 2)
        meta = MetaState()
        meta.essence = 1000
        meta.upgrades = {"vida": 1, "ouro": 1, "drop": 1, "lendaria": 1}
        meta.unlocked_legendary = True
        player = services.new_player("guerreiro", meta)
        self.assertEqual(player.max_hp, 85)
        self.assertEqual(player.gold, 65)

    def test_multiplayer_loopback(self):
        self.assertTrue(loopback_test())
        self.assertTrue(MultiplayerGame.loopback_test())
        game = MultiplayerGame(mode="hotseat", seed=9)
        self.assertEqual(len(game.state.players), 2)
        self.assertTrue(game.state.enemies)
        self.assertGreater(game.state.enemies[0]["max_hp"], 0)

    def test_six_classes_and_valid_pools(self):
        self.assertEqual(len(CLASSES), 6)
        self.assertEqual(set(CLASS_POOLS), set(CLASSES))
        for class_id, definition in CLASSES.items():
            player = services.new_player(class_id)
            self.assertEqual(player.class_id, class_id)
            self.assertEqual(player.char_class, definition.name)
            self.assertIsNotNone(player.equipped_weapon)
            self.assertIn(definition.start_relic, content.RELICS)
            self.assertTrue(all(card.id in CARDS for card in player.deck))
            self.assertTrue(all(card_id in CARDS for card_id in CLASS_POOLS[class_id]))
            self.assertEqual(len(get_reward_choices(class_id, random.Random(7), 3)), 3)

    def test_card_library_counts_and_new_effects(self):
        self.assertEqual(len(CARDS), 105)
        self.assertEqual(len(content.RELICS), 20)
        for card_id, template in CARDS.items():
            self.assertIn("upgrade", template)
            self.assertIsInstance(create_card(card_id).effects, list)
            self.assertTrue(create_card(card_id, upgraded=True).upgraded)
        effects = {
            effect["type"]
            for template in CARDS.values()
            for effect in template["effects"] + template["upgrade"].get("effects", [])
        }
        for name in ("souls_gain", "souls_spend_damage", "summon_spirit", "spirit_strike", "block_per_spirit"):
            self.assertIn(name, effects)
        self.assertEqual(len(content.BOSS_LEGENDARY), 5)
        self.assertTrue(all(weapon_id in WEAPONS for weapon_id in content.BOSS_LEGENDARY.values()))
        for weapon_id in ("cetro_da_morte", "olho_da_eternidade", "foice_da_deusa", "cajado_do_trono_abissal"):
            self.assertGreaterEqual(WEAPONS[weapon_id].min_act, 4)
        rng = random.Random(10)
        for _ in range(20):
            drop = random_weapon_drop(rng, act=1)
            self.assertIsNotNone(drop)
            self.assertEqual(drop.min_act, 1)

    def test_necromancer_gains_souls_on_kill(self):
        state = services.create_run("necromante", seed=11)
        player = state.player
        self.assertEqual(player.equipped_weapon.id, "bastao_necromante")
        self.assertEqual(player.get_status("almas"), 0)
        alvo = make_enemy(hp=1)
        alvo.hp = 0
        log = []
        _on_enemy_killed(player, alvo, log)
        self.assertEqual(player.get_status("almas"), 1)
        self.assertTrue(any("Alma" in mensagem for mensagem in log))

    def test_summoner_spirits_deal_damage_at_end_of_turn(self):
        state = services.create_run("invocador", seed=12)
        player = state.player
        card = create_card("convocar_espirito")
        log = []
        apply_effect(card.effects[0], player, [], None, state.rng, log)
        self.assertEqual(player.get_status("espiritos"), 1)
        alvo = make_enemy("Alvo", 100)
        tick_statuses_end_player(player, [alvo], log, state.rng)
        self.assertEqual(alvo.hp, 98)
        self.assertTrue(any("Espírito 1" in mensagem for mensagem in log))

    def test_five_acts_and_encounters_in_late_acts(self):
        self.assertEqual(content.MAX_ACT, 5)
        self.assertEqual(set(content.ACT_THEMES), {1, 2, 3, 4, 5})
        self.assertEqual(content.FINAL_BOSS_ID, "deusa_morte")
        self.assertIn(content.FINAL_BOSS_ID, content.ACT_POOLS[5]["boss"])
        for act in (4, 5):
            for kind in ("normal", "elite", "boss"):
                enemies = content.spawn_encounter(act, kind, random.Random(act))
                self.assertTrue(enemies)
                self.assertTrue(all(enemy.alive for enemy in enemies))
                self.assertTrue(all(enemy.id in content.ENEMIES for enemy in enemies))
                if kind == "boss":
                    self.assertTrue(all(enemy.is_boss for enemy in enemies))
        state = services.create_run("guerreiro", seed=13, act=6)
        self.assertTrue(state.endless)
        self.assertEqual(state.act, 6)
        self.assertEqual(len(state.layers), 9)

    def test_all_bosses_have_phase_two(self):
        bosses = {enemy_id: tpl for enemy_id, tpl in content.ENEMIES.items() if tpl.get("boss")}
        self.assertEqual(len(bosses), 8)
        for enemy_id, template in bosses.items():
            self.assertTrue(template["phase2_intents"], enemy_id)
            self.assertTrue(template["phase2_name"], enemy_id)
            enemy = content.make_enemy(template, random.Random(14))
            self.assertFalse(enemy.phase2)
            enemy.hp = 1
            log = []
            self.assertTrue(enemy.check_phase2(log))
            self.assertTrue(enemy.phase2)
            self.assertEqual(enemy.name, template["phase2_name"])
            self.assertEqual(enemy.intents, template["phase2_intents"])
            self.assertTrue(log)
            self.assertFalse(enemy.check_phase2(log))

    def test_new_enemy_intents_are_applicable(self):
        rng = random.Random(15)
        player = services.new_player("guerreiro")
        enemy = make_enemy()
        enemy.current_intent = {"type": "summon", "value": 2}
        apply_enemy_intent(enemy, player, rng, [])
        self.assertEqual(enemy.get_status("forca"), 2)

        player = services.new_player("guerreiro")
        enemy = make_enemy(hp=40)
        enemy.hp = 20
        enemy.current_intent = {"type": "drain", "value": 6}
        apply_enemy_intent(enemy, player, rng, [])
        self.assertEqual(player.hp, player.max_hp - 6)
        self.assertEqual(enemy.hp, 26)

        enemy = make_enemy()
        enemy.current_intent = {"type": "shield_buff", "block": 8, "status_value": 2}
        apply_enemy_intent(enemy, player, rng, [])
        self.assertEqual(enemy.block(), 8)
        self.assertEqual(enemy.get_status("forca"), 2)

        enemy.hp = 10
        enemy.current_intent = {"type": "heal", "value": 5}
        apply_enemy_intent(enemy, player, rng, [])
        self.assertEqual(enemy.hp, 15)

    def test_events_catalog(self):
        self.assertEqual(len(content.EVENTS), 16)
        self.assertEqual(len({event.id for event in content.EVENTS}), 16)
        for event in content.EVENTS:
            self.assertTrue(event.name)
            self.assertTrue(event.text)
            self.assertEqual(len(event.options), 3)
            self.assertTrue(all("effect" in option for option in event.options))
        self.assertIsNotNone(content.get_random_event(random.Random(16)))

    def test_resolve_treasure_gold_and_options(self):
        self.assertEqual(
            set(services.TREASURE_OPTIONS),
            {"ouro", "reliquia", "arma", "poção", "seguir"},
        )
        state = services.create_run("guerreiro", seed=17)
        gold = state.player.gold
        result = services.resolve_treasure(state, "ouro")
        self.assertTrue(result.ok)
        self.assertEqual(result.payload["gold"], state.player.gold - gold)
        self.assertGreater(state.player.gold, gold)
        self.assertTrue(services.resolve_treasure(state, "seguir").ok)

    def test_map_includes_treasure_node(self):
        self.assertEqual(mapgen.NODE_TREASURE, "tesouro")
        self.assertEqual(mapgen.SYMBOLS[mapgen.NODE_TREASURE], "T")
        self.assertEqual(mapgen.NAMES[mapgen.NODE_TREASURE], "Tesouro")
        found = False
        for seed in range(100):
            layers = mapgen.generate_act_map(1, random.Random(seed))
            found = any(node.kind == mapgen.NODE_TREASURE for layer in layers for node in layer)
            if found:
                break
        self.assertTrue(found)

    def test_save_preserves_endless_fields(self):
        state = services.create_endless_run(seed=18, class_id="necromante")
        state.pending_souls = 4
        state.pending_spirits = 2
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "endless.json")
            self.assertTrue(save.save_game(services.serialize_state(state), path))
            data = save.load_game(path)
            self.assertIsNotNone(data)
            restored = services.deserialize_state(data)
            self.assertTrue(restored.endless)
            self.assertEqual(restored.act, 6)
            self.assertEqual(restored.pending_souls, 4)
            self.assertEqual(restored.pending_spirits, 2)
            self.assertEqual(restored.meta.best_endless_act, 6)

    def test_endless_mode_and_meta_record(self):
        meta = MetaState()
        state = services.create_run("guerreiro", seed=19, meta=meta)
        self.assertFalse(state.endless)
        result = services.enter_endless_mode(state)
        self.assertTrue(result.ok)
        self.assertTrue(state.endless)
        self.assertEqual(state.act, 6)
        self.assertEqual(meta.best_endless_act, 6)
        self.assertFalse(meta.record_endless_act(5))
        self.assertTrue(meta.record_endless_act(7))
        self.assertEqual(meta.best_endless_act, 7)
        self.assertEqual(services.create_endless_run(seed=20).act, 6)
        self.assertEqual(services.boss_victory(state).terminal, "endless_offer")

    def test_multiplayer_local_and_hotseat_with_three_and_four_players(self):
        for mode in ("local", "hotseat"):
            for total in (3, 4):
                with self.subTest(mode=mode, total=total):
                    game = MultiplayerGame(
                        mode=mode,
                        max_players=total,
                        seed=21,
                        player_names=[f"Jogador {i + 1}" for i in range(total)],
                        player_classes=["guerreiro", "mago", "ladino", "guardiao"][:total],
                    )
                    self.assertEqual(len(game.state.players), total)
                    self.assertEqual(game.lobby.max_players, total)
                    self.assertTrue(game.state.enemies)
                    atual = game.state.active_index
                    self.assertTrue(game.play_card(atual, 0, 0).ok)
                    self.assertTrue(game.end_turn(atual).ok)
                    self.assertEqual(game.state.active_index, (atual + 1) % total)
                    copia = MultiplayerGame(mode=mode, max_players=total)
                    copia.apply_snapshot(game.snapshot())
                    self.assertEqual(len(copia.state.players), total)
                    self.assertEqual(copia.state.log, game.state.log)
                    self.assertTrue(game.start_draft().ok)
                    self.assertTrue(game.draft(0, game.state.draft_options[0]).ok)


if __name__ == "__main__":
    unittest.main()
