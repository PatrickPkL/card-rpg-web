import os
import random
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from cards.library import CARDS, CLASS_POOLS, create_card, get_reward_choices
from entities.classes import CLASSES
from entities.weapons import WEAPONS
from game import content, mapgen, services


class SmokeTests(unittest.TestCase):
    def test_classes_and_decks(self):
        self.assertEqual(len(CLASSES), 6)
        for class_id, definition in CLASSES.items():
            player = services.new_player(class_id)
            self.assertEqual(player.class_id, class_id)
            self.assertEqual(player.hp, player.max_hp)
            self.assertGreaterEqual(len(player.deck), 10)
            self.assertTrue(all(card.id in CARDS for card in player.deck))
            self.assertTrue(player.relics)
            self.assertIsNotNone(player.equipped_weapon)
            self.assertIn(player.equipped_weapon.id, WEAPONS)
            self.assertEqual(len(get_reward_choices(class_id, random.Random(1), 3)), 3)
            self.assertIn(definition.start_relic, content.RELICS)

    def test_card_library_consistency(self):
        self.assertEqual(len(CARDS), 105)
        self.assertEqual(set(CLASS_POOLS), set(CLASSES))
        for card_id, template in CARDS.items():
            card = create_card(card_id)
            self.assertEqual(card.id, card_id)
            self.assertIsInstance(card.effects, list)
            self.assertIn("upgrade", template)
            upgraded = create_card(card_id, upgraded=True)
            self.assertTrue(upgraded.upgraded)
        for class_id, pool in CLASS_POOLS.items():
            self.assertIn(class_id, CLASSES)
            self.assertTrue(pool)
            self.assertTrue(all(card_id in CARDS for card_id in pool))

    def test_encounters_and_map(self):
        self.assertEqual(content.MAX_ACT, 5)
        rng = random.Random(2)
        for act in range(1, content.MAX_ACT + 1):
            for kind in ("normal", "elite", "boss"):
                enemies = content.spawn_encounter(act, kind, rng)
                self.assertTrue(enemies)
                self.assertTrue(all(enemy.alive for enemy in enemies))
        layers = mapgen.generate_act_map(1, random.Random(3))
        self.assertTrue(layers)
        self.assertEqual(layers[-1][0].kind, mapgen.NODE_BOSS)
        self.assertTrue(
            any(
                node.kind == mapgen.NODE_TREASURE
                for seed in range(100)
                for layer in mapgen.generate_act_map(1, random.Random(seed))
                for node in layer
            )
        )
        self.assertEqual(mapgen.SYMBOLS[mapgen.NODE_TREASURE], "T")

    def test_bosses_and_fase_dois(self):
        bosses = [tpl for tpl in content.ENEMIES.values() if tpl.get("boss")]
        self.assertEqual(len(bosses), 8)
        for template in bosses:
            self.assertTrue(template.get("phase2_intents"))
            enemy = content.make_enemy(template, random.Random(4))
            enemy.hp = 1
            log = []
            self.assertTrue(enemy.check_phase2(log))
            self.assertTrue(enemy.phase2)
            self.assertTrue(log)

    def test_save_roundtrip(self):
        state = services.create_run("guardiao", seed=5)
        state.pending_souls = 3
        state.pending_spirits = 2
        data = services.serialize_state(state)
        restored = services.deserialize_state(data)
        self.assertEqual(restored.player.hp, state.player.hp)
        self.assertEqual(restored.act, 1)
        self.assertEqual(len(restored.player.deck), len(state.player.deck))
        self.assertEqual(restored.player.equipped_weapon.id, state.player.equipped_weapon.id)
        self.assertEqual(restored.pending_souls, 3)
        self.assertEqual(restored.pending_spirits, 2)


if __name__ == "__main__":
    unittest.main()
