from __future__ import annotations

import copy
from dataclasses import asdict, dataclass
from typing import Any, Dict, List, Optional


@dataclass
class Weapon:
    id: str
    name: str
    rarity: str
    class_affinity: str
    description: str
    icon_type: str
    bonuses: Dict[str, Any]
    upgrade_level: int = 0
    min_act: int = 1

    def clone(self) -> "Weapon":
        return copy.deepcopy(self)

    def upgraded(self) -> "Weapon":
        nova = self.clone()
        if nova.upgrade_level >= 3:
            return nova
        nova.upgrade_level += 1
        for chave in (
            "attack_bonus", "block_bonus", "start_energy", "poison_on_first_hit",
            "lifesteal_on_kill", "souls_on_kill", "spirits_on_start", "spirit_bonus", "souls_on_start",
        ):
            if isinstance(nova.bonuses.get(chave), (int, float)):
                nova.bonuses[chave] += 1
        if isinstance(nova.bonuses.get("crit_chance"), (int, float)):
            nova.bonuses["crit_chance"] = round(nova.bonuses["crit_chance"] + 0.05, 2)
        return nova

    def short(self) -> str:
        nivel = f" +{self.upgrade_level}" if self.upgrade_level else ""
        return f"{self.name}{nivel} ({self.rarity}) - {self.description}"

    def bonus(self, key: str, default: Any = 0) -> Any:
        return self.bonuses.get(key, default)

    def price(self) -> int:
        base = {"comum": 90, "incomum": 140, "rara": 220, "lendaria": 350}.get(self.rarity, 90)
        return base + 40 * self.upgrade_level

    def salvage_value(self) -> int:
        base = {"comum": 15, "incomum": 25, "rara": 35, "lendaria": 50}.get(self.rarity, 15)
        return base + 10 * self.upgrade_level

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Weapon":
        dados = dict(data)
        bonuses = copy.deepcopy(dados.get("bonuses") or {})
        nivel = int(dados.get("upgrade_level", 0) or 0)
        return cls(
            id=str(dados.get("id", "")),
            name=str(dados.get("name", "")),
            rarity=str(dados.get("rarity", "comum")),
            class_affinity=str(dados.get("class_affinity", "neutra")),
            description=str(dados.get("description", "")),
            icon_type=str(dados.get("icon_type", "espada")),
            bonuses=bonuses,
            upgrade_level=max(0, min(3, nivel)),
            min_act=max(1, int(dados.get("min_act", 1) or 1)),
        )


WEAPONS: Dict[str, Weapon] = {
    "espada_ferro": Weapon(
        id="espada_ferro", name="Espada de Ferro", rarity="comum", class_affinity="guerreiro",
        description="Uma espada simples e confiável, dada a todo guerreiro iniciante.",
        icon_type="espada", bonuses={"attack_bonus": 1, "bonus_card_id": "golpe"},
    ),
    "machado_guerra": Weapon(
        id="machado_guerra", name="Machado de Guerra", rarity="incomum", class_affinity="guerreiro",
        description="Um machado pesado que recompensa golpes diretos com mais dano.",
        icon_type="machado", bonuses={"attack_bonus": 2},
    ),
    "espada_runica": Weapon(
        id="espada_runica", name="Espada Rúnica", rarity="rara", class_affinity="guerreiro",
        description="Runas antigas aumentam o dano e melhoram a sorte dos ataques.",
        icon_type="espada", bonuses={"attack_bonus": 3, "crit_chance": 0.1},
    ),
    "cajado_aprendiz": Weapon(
        id="cajado_aprendiz", name="Cajado do Aprendiz", rarity="comum", class_affinity="mago",
        description="Um cajado modesto que guarda um pouco de energia para o primeiro turno.",
        icon_type="cajado", bonuses={"start_energy": 1, "bonus_card_id": "faisca"},
    ),
    "cajado_arcano": Weapon(
        id="cajado_arcano", name="Cajado Arcano", rarity="incomum", class_affinity="mago",
        description="Canaliza mana com facilidade e concede uma faísca extra.",
        icon_type="cajado", bonuses={"start_energy": 1, "crit_chance": 0.05, "bonus_card_id": "faisca"},
    ),
    "foice_eterea": Weapon(
        id="foice_eterea", name="Foice Etérea", rarity="rara", class_affinity="mago",
        description="Uma lâmina fantasmal que devolve parte do dano em vida ao matar.",
        icon_type="foice", bonuses={"attack_bonus": 2, "lifesteal_on_kill": 1},
    ),
    "adaga_oculta": Weapon(
        id="adaga_oculta", name="Adaga Oculta", rarity="comum", class_affinity="ladino",
        description="Lâmina curta e silenciosa, ideal para um primeiro golpe traiçoeiro.",
        icon_type="adaga", bonuses={"attack_bonus": 1, "crit_chance": 0.05, "bonus_card_id": "punhalada"},
    ),
    "adaga_envenenada": Weapon(
        id="adaga_envenenada", name="Adaga Envenenada", rarity="incomum", class_affinity="ladino",
        description="O veneno cobra seu preço logo no primeiro impacto.",
        icon_type="adaga", bonuses={"poison_on_first_hit": 2, "bonus_card_id": "punhalada"},
    ),
    "arco_sombras": Weapon(
        id="arco_sombras", name="Arco das Sombras", rarity="rara", class_affinity="ladino",
        description="Flechas disparadas da escuridão encontram pontos fracos com frequência.",
        icon_type="arco", bonuses={"attack_bonus": 2, "crit_chance": 0.15, "bonus_card_id": "esquiva"},
    ),
    "escudo_legiao": Weapon(
        id="escudo_legiao", name="Escudo da Legião", rarity="comum", class_affinity="guardiao",
        description="Escudo de ferro forjado para proteger a linha de batalha.",
        icon_type="escudo", bonuses={"block_bonus": 2, "bonus_card_id": "bloquear"},
    ),
    "escudo_torres": Weapon(
        id="escudo_torres", name="Escudo das Torres", rarity="incomum", class_affinity="guardiao",
        description="Reforçado com placas de pedra, segura o impacto das investidas.",
        icon_type="escudo", bonuses={"block_bonus": 4},
    ),
    "machado_ancoes": Weapon(
        id="machado_ancoes", name="Machado dos Anciões", rarity="rara", class_affinity="guardiao",
        description="Arma cerimonial que protege seu portador e reforça a defesa.",
        icon_type="machado", bonuses={"attack_bonus": 2, "block_bonus": 3},
    ),
    "aurora_eterna": Weapon(
        id="aurora_eterna", name="Aurora Eterna", rarity="lendaria", class_affinity="neutra",
        description="Espada de luz que desperta com energia renovada a cada combate.",
        icon_type="espada", bonuses={"attack_bonus": 4, "start_energy": 1, "crit_chance": 0.1},
    ),
    "olho_do_abismo": Weapon(
        id="olho_do_abismo", name="Olho do Abismo", rarity="lendaria", class_affinity="neutra",
        description="Cajado que sussurra segredos e transforma conhecimento em vantagem.",
        icon_type="cajado", bonuses={"start_energy": 2, "crit_chance": 0.2, "bonus_card_id": "barreira_arcana"},
    ),
    "crepusculo": Weapon(
        id="crepusculo", name="Crepúsculo", rarity="lendaria", class_affinity="neutra",
        description="Arco que envenena o primeiro alvo e recompensa cada vitória.",
        icon_type="arco", bonuses={"attack_bonus": 3, "poison_on_first_hit": 3, "lifesteal_on_kill": 1},
    ),
    "foice_do_fim": Weapon(
        id="foice_do_fim", name="Foice do Fim", rarity="lendaria", class_affinity="neutra",
        description="A foice que colhe batalhas e devolve vida ao seu portador.",
        icon_type="foice", bonuses={"attack_bonus": 5, "lifesteal_on_kill": 2, "crit_chance": 0.15},
    ),
    "bastao_necromante": Weapon(
        id="bastao_necromante", name="Bastão do Necromante", rarity="comum", class_affinity="necromante",
        description="Impacta com Toque Funesto e aumenta o dano do Necromante.",
        icon_type="cajado", bonuses={"attack_bonus": 1, "bonus_card_id": "toque_funesto"},
    ),
    "cajado_invocador": Weapon(
        id="cajado_invocador", name="Cajado do Invocador", rarity="comum", class_affinity="invocador",
        description="Fortalece Convocar Espírito e inicia cada combate com 1 Espírito.",
        icon_type="cajado", bonuses={"bonus_card_id": "convocar_espirito", "spirits_on_start": 1},
    ),
    "foice_cemitereal": Weapon(
        id="foice_cemitereal", name="Foice Cemitereal", rarity="incomum", class_affinity="necromante",
        description="Dano extra e mais Almas quando um inimigo cai.",
        icon_type="foice", bonuses={"attack_bonus": 2, "souls_on_kill": 1},
    ),
    "orbe_da_colheita": Weapon(
        id="orbe_da_colheita", name="Orbe da Colheita", rarity="rara", class_affinity="necromante",
        description="Acumula Almas em dobro a cada queda.",
        icon_type="orbe", bonuses={"attack_bonus": 1, "souls_on_kill": 2},
    ),
    "bastao_da_legiao": Weapon(
        id="bastao_da_legiao", name="Bastão da Legião", rarity="incomum", class_affinity="invocador",
        description="Mais defesa e um Espírito extra no início da luta.",
        icon_type="cajado", bonuses={"block_bonus": 2, "spirits_on_start": 1},
    ),
    "lanterna_eterea": Weapon(
        id="lanterna_eterea", name="Lanterna Etérea", rarity="rara", class_affinity="invocador",
        description="Ilumina o campo: Espíritos mais fortes e energia inicial extra.",
        icon_type="orbe", bonuses={"spirit_bonus": 1, "spirits_on_start": 1, "start_energy": 1},
    ),
    "cetro_da_morte": Weapon(
        id="cetro_da_morte", name="Cetro da Morte", rarity="lendaria", class_affinity="necromante",
        description="Troféu do Rei das Almas. Começa com Almas e colhe mais a cada queda.",
        icon_type="cajado", bonuses={"attack_bonus": 3, "souls_on_start": 3, "souls_on_kill": 1},
        min_act=4,
    ),
    "olho_da_eternidade": Weapon(
        id="olho_da_eternidade", name="Olho da Eternidade", rarity="lendaria", class_affinity="neutra",
        description="Troféu do Guardião do Cemitério. Um olhar que atravessa quatro atos.",
        icon_type="orbe", bonuses={"attack_bonus": 3, "crit_chance": 0.2, "block_bonus": 2},
        min_act=4,
    ),
    "foice_da_deusa": Weapon(
        id="foice_da_deusa", name="Foice da Deusa", rarity="lendaria", class_affinity="neutra",
        description="Troféu final da Deusa da Morte. Cada vitória devolve vida.",
        icon_type="foice", bonuses={"attack_bonus": 5, "lifesteal_on_kill": 3, "crit_chance": 0.15},
        min_act=5,
    ),
    "cajado_do_trono_abissal": Weapon(
        id="cajado_do_trono_abissal", name="Cajado do Trono Abissal", rarity="lendaria", class_affinity="invocador",
        description="Troféu final do Trono Abissal. Invocações passam a dominar o campo.",
        icon_type="cajado", bonuses={"attack_bonus": 2, "spirit_bonus": 2, "spirits_on_start": 2},
        min_act=5,
    ),
}

DROP_WEIGHTS: Dict[str, int] = {"comum": 25, "incomum": 40, "rara": 25, "lendaria": 10}


def get_weapon(wid: str) -> Optional[Weapon]:
    return WEAPONS.get(wid)


def create_weapon(wid: str, upgrade_level: int = 0) -> Optional[Weapon]:
    arma = get_weapon(wid)
    if arma is None:
        return None
    copia = arma.clone()
    copia.upgrade_level = max(0, min(3, upgrade_level))
    for _ in range(copia.upgrade_level):
        copia = copia.upgraded()
    return copia


def random_weapon_drop(rng: Any, rarity: Optional[str] = None, act: int = 1) -> Optional[Weapon]:
    if rarity is not None:
        pool = [arma for arma in WEAPONS.values() if arma.rarity == rarity and arma.min_act <= act]
    else:
        pool = [arma for arma in WEAPONS.values() if arma.min_act <= act]
    if not pool:
        return None
    if rarity is None:
        pesos = [DROP_WEIGHTS.get(arma.rarity, 0) for arma in pool]
        escolhida = rng.choices(pool, weights=pesos, k=1)[0]
    else:
        escolhida = rng.choice(pool)
    return escolhida.clone()


def weapons_for_class(cid: str) -> List[Weapon]:
    return [arma.clone() for arma in WEAPONS.values() if arma.class_affinity in (cid, "neutra")]
