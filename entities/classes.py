from __future__ import annotations

from dataclasses import dataclass, field
from typing import List, Dict, Any


@dataclass
class ClassDef:
    id: str
    name: str
    description: str
    max_hp: int
    max_energy: int
    gold: int
    start_relic: str
    start_deck: List[str]  # card template ids


CLASSES: Dict[str, ClassDef] = {
    "guerreiro": ClassDef(
        id="guerreiro",
        name="Guerreiro",
        description="Especialista em ataques poderosos e escalar Força. Tanque agressivo.",
        max_hp=80,
        max_energy=3,
        gold=50,
        start_relic="amuleto_forca",
        start_deck=[
            "golpe", "golpe", "golpe", "golpe", "golpe",
            "defesa", "defesa", "defesa", "defesa",
            "golpe_pesado",
        ],
    ),
    "mago": ClassDef(
        id="mago",
        name="Mago",
        description="Manipula energia e lança magias devastadoras em área. Frágil porém explosivo.",
        max_hp=65,
        max_energy=3,
        gold=50,
        start_relic="cajado_arcano",
        start_deck=[
            "faisca", "faisca", "faisca", "faisca",
            "barreira_arcana", "barreira_arcana", "barreira_arcana", "barreira_arcana",
            "rajada_arcana", "canalizar",
        ],
    ),
    "ladino": ClassDef(
        id="ladino",
        name="Ladino",
        description="Ataques rápidos, veneno e truques. Compra muitas cartas e aplica debuffs.",
        max_hp=70,
        max_energy=3,
        gold=60,
        start_relic="adaga_envenenada",
        start_deck=[
            "punhalada", "punhalada", "punhalada", "punhalada", "punhalada",
            "esquiva", "esquiva", "esquiva",
            "preparar", "bomba_fumaca",
        ],
    ),
    "guardiao": ClassDef(
        id="guardiao",
        name="Guardião",
        description="Mestre da defesa e contra-ataques. Usa Escudo como arma e resiste a tudo.",
        max_hp=90,
        max_energy=3,
        gold=50,
        start_relic="escudo_antigo",
        start_deck=[
            "golpe_escudo", "golpe_escudo", "golpe_escudo", "golpe_escudo",
            "bloquear", "bloquear", "bloquear", "bloquear",
            "fortificar", "provocar",
        ],
    ),
    "necromante": ClassDef(
        id="necromante",
        name="Necromante",
        description="Acumula Almas ao derrubar inimigos e as converte em dano, cura e poder.",
        max_hp=68,
        max_energy=3,
        gold=55,
        start_relic="coroa_das_almas",
        start_deck=[
            "toque_funesto", "toque_funesto", "toque_funesto", "toque_funesto", "toque_funesto",
            "barreira_ossea", "barreira_ossea", "barreira_ossea",
            "colheita_almas", "lancar_osso",
        ],
    ),
    "invocador": ClassDef(
        id="invocador",
        name="Invocador",
        description="Convoca Espíritos persistentes que atacam e protegem a cada turno.",
        max_hp=72,
        max_energy=3,
        gold=55,
        start_relic="totem_dos_espiritos",
        start_deck=[
            "investida_espiritual", "investida_espiritual", "investida_espiritual",
            "investida_espiritual", "investida_espiritual",
            "aura_protetora", "aura_protetora", "aura_protetora",
            "convocar_espirito", "eco_arcano",
        ],
    ),
}


def list_classes() -> List[ClassDef]:
    return list(CLASSES.values())
