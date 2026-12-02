from __future__ import annotations

import json
import os
from dataclasses import dataclass, field
from typing import Any, Dict


META_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "meta_save.json")

UPGRADE_COSTS: Dict[str, int] = {"vida": 20, "ouro": 25, "drop": 35, "lendaria": 60}

upgrade_names: Dict[str, str] = {
    "vida": "Vida",
    "ouro": "Ouro",
    "drop": "Drop",
    "lendaria": "Lendária",
}


@dataclass
class MetaState:
    runs: int = 0
    wins: int = 0
    kills: int = 0
    weapons_found: int = 0
    essence: int = 0
    upgrades: Dict[str, int] = field(default_factory=dict)
    unlocked_legendary: bool = False
    best_endless_act: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "runs": self.runs,
            "wins": self.wins,
            "kills": self.kills,
            "weapons_found": self.weapons_found,
            "essence": self.essence,
            "upgrades": dict(self.upgrades),
            "unlocked_legendary": self.unlocked_legendary,
            "best_endless_act": self.best_endless_act,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "MetaState":
        dados = data if isinstance(data, dict) else {}
        upgrades = {str(k): int(v) for k, v in (dados.get("upgrades") or {}).items()}
        return cls(
            runs=int(dados.get("runs", 0) or 0),
            wins=int(dados.get("wins", 0) or 0),
            kills=int(dados.get("kills", 0) or 0),
            weapons_found=int(dados.get("weapons_found", 0) or 0),
            essence=int(dados.get("essence", 0) or 0),
            upgrades=upgrades,
            unlocked_legendary=bool(dados.get("unlocked_legendary", False)),
            best_endless_act=max(0, int(dados.get("best_endless_act", 0) or 0)),
        )

    def record_endless_act(self, act: int) -> bool:
        if act <= self.best_endless_act:
            return False
        self.best_endless_act = max(0, int(act))
        return True

    def upgrade_cost(self, key: str) -> int:
        if key not in UPGRADE_COSTS:
            return 0
        return UPGRADE_COSTS[key] + 15 * self.upgrades.get(key, 0)

    def can_upgrade(self, key: str) -> bool:
        custo = self.upgrade_cost(key)
        return custo > 0 and self.essence >= custo

    def apply_upgrade(self, key: str) -> bool:
        if not self.can_upgrade(key):
            return False
        self.essence -= self.upgrade_cost(key)
        self.upgrades[key] = self.upgrades.get(key, 0) + 1
        if key == "lendaria" or self.essence >= 60:
            self.unlocked_legendary = True
        return True


def load_meta(path: str = META_PATH) -> MetaState:
    if not os.path.exists(path):
        return MetaState()
    try:
        with open(path, "r", encoding="utf-8") as arquivo:
            return MetaState.from_dict(json.load(arquivo))
    except Exception:
        return MetaState()


def save_meta(meta: MetaState, path: str = META_PATH) -> bool:
    temporario = path + ".tmp"
    try:
        diretorio = os.path.dirname(path)
        if diretorio:
            os.makedirs(diretorio, exist_ok=True)
        with open(temporario, "w", encoding="utf-8") as arquivo:
            json.dump(meta.to_dict(), arquivo, ensure_ascii=False, indent=2)
        os.replace(temporario, path)
        return True
    except Exception:
        if os.path.exists(temporario):
            try:
                os.remove(temporario)
            except Exception:
                pass
        return False


def award_meta(meta: MetaState, outcome: str, kills: int = 0, weapons_found: int = 0) -> MetaState:
    meta.runs += 1
    if outcome == "won":
        meta.wins += 1
        meta.essence += 5
    elif outcome == "dead":
        meta.essence += 2
    elif outcome == "quit":
        meta.essence += 1
    meta.kills += kills
    meta.weapons_found += weapons_found
    if meta.essence >= 60 or meta.upgrades.get("lendaria", 0) > 0:
        meta.unlocked_legendary = True
    return meta
