from __future__ import annotations

import json
import os
from typing import Any, Dict, Optional
from dataclasses import asdict

from entities.combatant import Player
from entities.weapons import Weapon
from cards.base import Card

SAVE_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "savegame.json")
SAVE_VERSION = 2


def card_to_dict(c: Card) -> Dict[str, Any]:
    return {"id": c.id, "upgraded": c.upgraded}


def weapon_to_dict(weapon: Optional[Weapon]) -> Optional[Dict[str, Any]]:
    if weapon is None:
        return None
    return weapon.to_dict()


def save_game(state: Dict[str, Any], path: str = SAVE_PATH) -> bool:
    payload = dict(state)
    payload.setdefault("version", SAVE_VERSION)
    temporary = f"{path}.tmp"
    try:
        diretorio = os.path.dirname(path)
        if diretorio:
            os.makedirs(diretorio, exist_ok=True)
        with open(temporary, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
        os.replace(temporary, path)
        return True
    except Exception:
        if os.path.exists(temporary):
            try:
                os.remove(temporary)
            except Exception:
                pass
        return False


def load_game(path: str = SAVE_PATH) -> Optional[Dict[str, Any]]:
    if not os.path.exists(path):
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def delete_save(path: str = SAVE_PATH) -> None:
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass
