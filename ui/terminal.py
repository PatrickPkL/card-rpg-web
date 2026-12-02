from __future__ import annotations

import os
import sys
from typing import List, Optional


def clear() -> None:
    try:
        if os.name == "nt":
            os.system("cls")
        else:
            os.system("clear")
    except Exception:
        pass


def line(char: str = "-", n: int = 60) -> str:
    return char * n


def print_header(title: str) -> None:
    print(line("="))
    print(title)
    print(line("="))


def pause(msg: str = "Pressione Enter para continuar...") -> None:
    try:
        input(msg)
    except EOFError:
        pass


def choose(prompt: str, options: List[str], allow_back: bool = False) -> int:
    """Return 0-based index, or -1 if back chosen."""
    while True:
        for i, opt in enumerate(options, 1):
            print(f"  {i}) {opt}")
        if allow_back:
            print("  0) Voltar")
        try:
            raw = input(prompt).strip()
        except EOFError:
            return 0 if options else -1
        if allow_back and raw == "0":
            return -1
        if raw.isdigit():
            idx = int(raw) - 1
            if 0 <= idx < len(options):
                return idx
        print("Escolha inválida. Tente novamente.")


def ask_text(prompt: str, default: Optional[str] = None) -> str:
    try:
        raw = input(prompt).strip()
    except EOFError:
        return default or ""
    if not raw and default is not None:
        return default
    return raw


def yn(prompt: str, default: bool = False) -> bool:
    suf = "[S/n]" if default else "[s/N]"
    try:
        raw = input(f"{prompt} {suf} ").strip().lower()
    except EOFError:
        return default
    if not raw:
        return default
    return raw in ("s", "sim", "y", "yes")


MAP_LEGEND = "Legenda: C=Combate, E=Elite, ?=Evento, D=Descanso, $=Loja, T=Tesouro, B=Chefe, x=feito"


def map_legend() -> str:
    return MAP_LEGEND


def status_text(statuses: dict) -> str:
    try:
        from game.services import STATUS_NAMES
    except Exception:
        STATUS_NAMES = {}
    return " | ".join(f"{STATUS_NAMES.get(key, key)} {value}" for key, value in statuses.items() if value)


def fmt_statuses(statuses: dict) -> str:
    return status_text(statuses)
