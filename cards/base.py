from __future__ import annotations

import copy
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional


@dataclass
class Card:
    id: str
    name: str
    cost: int
    ctype: str  # ataque, defesa, habilidade, poder
    rarity: str  # comum, incomum, rara
    target: str  # inimigo, self, todos_inimigos, nenhum
    description: str
    effects: List[Dict[str, Any]] = field(default_factory=list)
    exhaust: bool = False
    upgraded: bool = False

    def clone(self) -> "Card":
        return copy.deepcopy(self)

    def short(self) -> str:
        up = "+" if self.upgraded else ""
        return f"[{self.cost}] {self.name}{up} ({self.ctype}) - {self.description}"

    def can_play(self, energy: int) -> bool:
        return energy >= self.cost


def make_card(template: Dict[str, Any], upgraded: bool = False) -> Card:
    data = copy.deepcopy(template)
    if upgraded and "upgrade" in data:
        up = data.pop("upgrade")
        # simple field overrides
        for k, v in up.items():
            if k == "effects":
                data["effects"] = copy.deepcopy(v)
            elif k == "add_effects":
                data.setdefault("effects", []).extend(copy.deepcopy(v))
            else:
                data[k] = v
        data["upgraded"] = True
    else:
        data.pop("upgrade", None)
        data["upgraded"] = upgraded
    data.setdefault("exhaust", False)
    return Card(**data)
