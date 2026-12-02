from __future__ import annotations

import copy
from dataclasses import dataclass, field
from typing import Dict, List, Optional
import random

from cards.base import Card
from entities.weapons import Weapon


@dataclass
class Combatant:
    name: str
    max_hp: int
    hp: int
    statuses: Dict[str, int] = field(default_factory=dict)

    @property
    def alive(self) -> bool:
        return self.hp > 0

    def get_status(self, key: str) -> int:
        return int(self.statuses.get(key, 0))

    def add_status(self, key: str, amount: int) -> None:
        if amount == 0:
            return
        self.statuses[key] = self.get_status(key) + amount
        if self.statuses[key] == 0:
            self.statuses.pop(key, None)

    def set_status(self, key: str, amount: int) -> None:
        if amount <= 0:
            self.statuses.pop(key, None)
        else:
            self.statuses[key] = amount

    def block(self) -> int:
        return self.get_status("escudo")

    def gain_block(self, amount: int) -> int:
        if amount <= 0:
            return 0
        self.add_status("escudo", amount)
        return amount

    def take_damage(self, amount: int, ignore_vulnerable: bool = False) -> int:
        if amount <= 0 or not self.alive:
            return 0
        dmg = amount
        if not ignore_vulnerable and self.get_status("vulneravel") > 0:
            dmg = (dmg * 3) // 2
        blk = self.block()
        absorbed = min(blk, dmg)
        if absorbed:
            self.add_status("escudo", -absorbed)
        dealt = dmg - absorbed
        if dealt > 0:
            self.hp = max(0, self.hp - dealt)
            self.on_hp_lost(dealt)
        return dealt

    def lose_hp(self, amount: int) -> int:
        if amount <= 0 or not self.alive:
            return 0
        lost = min(amount, self.hp)
        self.hp -= lost
        self.on_hp_lost(lost)
        return lost

    def on_hp_lost(self, amount: int) -> None:
        return None

    def heal(self, amount: int) -> int:
        if amount <= 0 or not self.alive:
            return 0
        before = self.hp
        self.hp = min(self.max_hp, self.hp + amount)
        return self.hp - before


@dataclass
class Player(Combatant):
    energy: int = 3
    max_energy: int = 3
    gold: int = 50
    deck: List[Card] = field(default_factory=list)
    draw_pile: List[Card] = field(default_factory=list)
    hand: List[Card] = field(default_factory=list)
    discard_pile: List[Card] = field(default_factory=list)
    exhaust_pile: List[Card] = field(default_factory=list)
    relics: List[str] = field(default_factory=list)
    char_class: str = ""
    draw_per_turn: int = 5
    equipped_weapon: Optional[Weapon] = None
    weapons: List[Weapon] = field(default_factory=list)
    potions: List[str] = field(default_factory=list)

    def on_hp_lost(self, amount: int) -> None:
        if "sangue_berserker" in self.relics and amount > 0:
            self.add_status("forca", 1)

    def reset_for_combat(self, rng: random.Random) -> None:
        self.statuses = {k: v for k, v in self.statuses.items() if k in ("forca_perm",)}
        # convert perm strength into combat strength
        if "forca_perm" in self.statuses:
            self.statuses["forca"] = self.statuses.get("forca", 0) + self.statuses.pop("forca_perm")
        self.draw_pile = [c.clone() for c in self.deck]
        rng.shuffle(self.draw_pile)
        self.hand = []
        self.discard_pile = []
        self.exhaust_pile = []
        self.energy = self.max_energy

    def draw(self, n: int, rng: random.Random) -> List[Card]:
        drawn: List[Card] = []
        for _ in range(n):
            if not self.draw_pile:
                if not self.discard_pile:
                    break
                self.draw_pile = self.discard_pile
                self.discard_pile = []
                rng.shuffle(self.draw_pile)
            if self.draw_pile:
                card = self.draw_pile.pop()
                self.hand.append(card)
                drawn.append(card)
        return drawn

    def start_turn(self, rng: random.Random) -> None:
        self.set_status("escudo", 0)
        self.energy = self.max_energy
        # start-of-turn relic hooks handled in combat
        self.draw(self.draw_per_turn, rng)

    def end_turn(self) -> None:
        # fraqueza/forca decay? keep persistent; poison ticks handled in combat
        while self.hand:
            self.discard_pile.append(self.hand.pop())


@dataclass
class Enemy(Combatant):
    id: str = ""
    intents: List[Dict] = field(default_factory=list)
    intent_index: int = 0
    current_intent: Optional[Dict] = None
    gold_reward: int = 0
    act: int = 1
    is_boss: bool = False
    phase2: bool = False
    phase2_trigger: float = 0.5
    phase2_intents: List[Dict] = field(default_factory=list)
    phase2_name: str = ""
    phase2_text: str = ""

    def check_phase2(self, log: Optional[List[str]] = None) -> bool:
        if self.phase2 or not self.is_boss or not self.alive:
            return False
        if self.hp > self.max_hp * self.phase2_trigger:
            return False
        self.phase2 = True
        if self.phase2_name:
            self.name = self.phase2_name
        if self.phase2_intents:
            self.intents = copy.deepcopy(self.phase2_intents)
        mensagem = self.phase2_text or f"{self.name} entra na Fase 2!"
        if log is not None:
            log.append(mensagem)
        return True

    def choose_intent(self, rng: random.Random) -> Dict:
        intents = self.phase2_intents if self.phase2 and self.phase2_intents else self.intents
        if not intents:
            self.current_intent = {"type": "defend", "value": 5, "text": "defende 5"}
            return self.current_intent
        self.current_intent = copy.deepcopy(rng.choice(intents))
        return self.current_intent

    def intent_text(self) -> str:
        if not self.current_intent:
            return "..."
        return self.current_intent.get("text", self.current_intent.get("type", "?"))
