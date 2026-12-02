from __future__ import annotations

import random
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from cards.base import Card
from cards.effects import (
    apply_effect,
    apply_enemy_intent,
    tick_statuses_end_enemy,
    tick_statuses_end_player,
    tick_statuses_start_player,
)
from cards.library import CARDS, CLASS_POOLS, create_card, get_reward_choices, get_shop_cards, card_price
from entities.classes import CLASSES
from entities.combatant import Enemy, Player
from entities.weapons import WEAPONS, Weapon, create_weapon, get_weapon
from game import content, mapgen, save
from game.meta import MetaState, UPGRADE_COSTS, award_meta, load_meta, save_meta


STATUS_NAMES: Dict[str, str] = {
    "escudo": "Escudo",
    "forca": "Força",
    "vulneravel": "Vulnerável",
    "fraqueza": "Fraqueza",
    "veneno": "Veneno",
    "espinhos": "Espinhos",
    "arte_veneno": "Arte do Veneno",
    "regeneracao": "Regeneração",
    "foco": "Foco",
    "retenção": "Retenção",
    "forca_perm": "Força",
    "almas": "Almas",
    "espiritos": "Espíritos",
    "veneno_primeiro_ataque": "Veneno Inicial",
}

POTIONS: Dict[str, Dict[str, Any]] = {
    "pocao_cura": {"id": "pocao_cura", "name": "Poção de Cura", "description": "Cura 20 de HP.", "effect": "heal", "value": 20, "price": 45},
    "pocao_furia": {"id": "pocao_furia", "name": "Poção de Fúria", "description": "+3 de Força neste combate.", "effect": "forca", "value": 3, "price": 55},
    "pocao_energia": {"id": "pocao_energia", "name": "Poção de Energia", "description": "+2 de Energia imediata.", "effect": "energia", "value": 2, "price": 50},
    "pocao_escudo": {"id": "pocao_escudo", "name": "Poção de Escudo", "description": "+15 de Escudo.", "effect": "escudo", "value": 15, "price": 50},
    "pocao_veneno": {"id": "pocao_veneno", "name": "Poção de Veneno", "description": "6 de Veneno em todos os inimigos.", "effect": "veneno", "value": 6, "price": 60},
}

START_WEAPONS: Dict[str, str] = {
    "guerreiro": "espada_ferro",
    "mago": "cajado_aprendiz",
    "ladino": "adaga_oculta",
    "guardiao": "escudo_legiao",
    "necromante": "bastao_necromante",
    "invocador": "cajado_invocador",
}


@dataclass
class RunState:
    player: Player
    act: int
    rng_seed: int
    rng: random.Random
    layers: List[List[mapgen.Node]]
    current_row: int
    current_col: Optional[int]
    floor: int = 0
    pending_curse_vuln: int = 0
    game_won: bool = False
    kills: int = 0
    weapons_found: int = 0
    potions_found: int = 0
    endless: bool = False
    pending_souls: int = 0
    pending_spirits: int = 0
    meta: MetaState = field(default_factory=MetaState)


@dataclass
class Resolution:
    ok: bool = True
    messages: List[str] = field(default_factory=list)
    payload: Any = None
    terminal: str = "continue"


@dataclass
class ShopOffer:
    cards: List[Optional[Card]]
    prices: List[int]
    relic: Optional[str]
    relic_price: int
    weapon: Optional[Weapon]
    weapon_price: int
    potion: Optional[str]
    potion_price: int
    remove_price: int
    heal_price: int
    heal_amount: int


@dataclass
class CombatSetup:
    enemies: List[Enemy]
    log: List[str]


def get_class_id(player: Player) -> str:
    cid = getattr(player, "class_id", None)
    if cid and cid in CLASSES:
        return str(cid)
    for key, definition in CLASSES.items():
        if definition.name == player.char_class:
            setattr(player, "class_id", key)
            return key
    return "guerreiro"


def new_player(class_id: str, meta: Optional[MetaState] = None) -> Player:
    definition = CLASSES.get(class_id, CLASSES["guerreiro"])
    meta = meta or MetaState()
    bonus_hp = 5 * meta.upgrades.get("vida", 0)
    deck = [create_card(cid) for cid in definition.start_deck]
    player = Player(
        name=definition.name,
        max_hp=definition.max_hp + bonus_hp,
        hp=definition.max_hp + bonus_hp,
        energy=definition.max_energy,
        max_energy=definition.max_energy,
        gold=definition.gold + 15 * meta.upgrades.get("ouro", 0),
        deck=deck,
        relics=[definition.start_relic],
        char_class=definition.name,
    )
    setattr(player, "class_id", definition.id)
    weapon_id = START_WEAPONS.get(definition.id)
    weapon = create_weapon(weapon_id) if weapon_id else None
    if weapon is not None:
        player.weapons.append(weapon)
        equip_weapon(player, weapon)
    return player


def create_run(
    class_id: str,
    seed: Optional[int] = None,
    meta: Optional[MetaState] = None,
    act: int = 1,
    endless: bool = False,
) -> RunState:
    semente = seed if seed is not None else random.randint(0, 10**9)
    rng = random.Random(semente)
    player = new_player(class_id, meta)
    ato = max(1, int(act))
    layers = mapgen.generate_act_map(ato, rng)
    meta_estado = meta or MetaState()
    if ato > content.MAX_ACT:
        meta_estado.record_endless_act(ato)
    return RunState(
        player=player,
        act=ato,
        rng_seed=semente,
        rng=rng,
        layers=layers,
        current_row=0,
        current_col=None,
        endless=endless or ato > content.MAX_ACT,
        meta=meta_estado,
    )


def create_endless_run(
    seed: Optional[int] = None, meta: Optional[MetaState] = None, class_id: str = "guerreiro"
) -> RunState:
    return create_run(class_id, seed=seed, meta=meta, act=content.MAX_ACT + 1, endless=True)


def enter_endless_mode(state: RunState) -> Resolution:
    state.endless = True
    state.act = max(state.act, content.MAX_ACT + 1)
    state.floor = 0
    state.layers = mapgen.generate_act_map(state.act, state.rng)
    state.current_row = 0
    state.current_col = None
    state.meta.record_endless_act(state.act)
    return Resolution(True, [f"Modo Infinito iniciado no Ato {state.act}!"])


def act_theme(state: RunState) -> str:
    return content.get_act_theme(state.act)


def equip_weapon(player: Player, weapon: Weapon) -> None:
    if all(item.id != weapon.id or item.upgrade_level != weapon.upgrade_level for item in player.weapons):
        player.weapons.append(weapon.clone())
    player.equipped_weapon = weapon.clone()
    card_id = str(weapon.bonus("bonus_card_id", "") or "")
    if card_id and card_id in CARDS and not any(card.id == card_id for card in player.deck):
        player.deck.append(create_card(card_id))


def _to_jsonable(obj: Any) -> Any:
    if isinstance(obj, tuple):
        return ["__tuple__", [_to_jsonable(item) for item in obj]]
    if isinstance(obj, list):
        return [_to_jsonable(item) for item in obj]
    if isinstance(obj, dict):
        return {key: _to_jsonable(value) for key, value in obj.items()}
    return obj


def _from_jsonable(obj: Any) -> Any:
    if isinstance(obj, list):
        if len(obj) == 2 and obj[0] == "__tuple__":
            return tuple(_from_jsonable(item) for item in obj[1])
        return [_from_jsonable(item) for item in obj]
    if isinstance(obj, dict):
        return {key: _from_jsonable(value) for key, value in obj.items()}
    return obj


def serialize_state(state: RunState) -> Dict[str, Any]:
    p = state.player
    layers_data = []
    for layer in state.layers:
        layers_data.append([
            {"kind": n.kind, "row": n.row, "col": n.col, "next": n.next_indices, "done": n.done}
            for n in layer
        ])
    return {
        "version": save.SAVE_VERSION,
        "act": state.act,
        "rng_seed": state.rng_seed,
        "rng_state_full": _to_jsonable(state.rng.getstate()),
        "current_row": state.current_row,
        "current_col": state.current_col,
        "floor": state.floor,
        "pending_curse_vuln": state.pending_curse_vuln,
        "game_won": state.game_won,
        "kills": state.kills,
        "weapons_found": state.weapons_found,
        "potions_found": state.potions_found,
        "endless": state.endless,
        "pending_souls": state.pending_souls,
        "pending_spirits": state.pending_spirits,
        "class_id": get_class_id(p),
        "meta": state.meta.to_dict(),
        "player": {
            "name": p.name,
            "max_hp": p.max_hp,
            "hp": p.hp,
            "energy": p.energy,
            "max_energy": p.max_energy,
            "gold": p.gold,
            "relics": list(p.relics),
            "char_class": p.char_class,
            "deck": [save.card_to_dict(c) for c in p.deck],
            "weapons": [w.to_dict() for w in p.weapons],
            "equipped_weapon": save.weapon_to_dict(p.equipped_weapon),
            "potions": list(p.potions),
        },
        "layers": layers_data,
    }


def deserialize_state(data: Dict[str, Any]) -> RunState:
    pd = data.get("player", {})
    meta = MetaState.from_dict(data.get("meta", {}))
    equipped_data = pd.get("equipped_weapon")
    equipped = Weapon.from_dict(equipped_data) if equipped_data else None
    player = Player(
        name=pd.get("name", "Aventureiro"),
        max_hp=int(pd.get("max_hp", 70)),
        hp=int(pd.get("hp", 70)),
        energy=int(pd.get("energy", pd.get("max_energy", 3))),
        max_energy=int(pd.get("max_energy", 3)),
        gold=int(pd.get("gold", 50)),
        relics=list(pd.get("relics", [])),
        char_class=pd.get("char_class", "Aventureiro"),
        deck=[create_card(c["id"], upgraded=c.get("upgraded", False)) for c in pd.get("deck", []) if c.get("id") in CARDS],
        equipped_weapon=equipped,
        weapons=[Weapon.from_dict(w) for w in pd.get("weapons", [])],
        potions=[str(p) for p in pd.get("potions", []) if p in POTIONS],
    )
    setattr(player, "class_id", data.get("class_id", get_class_id(player)))
    layers = []
    for layer in data.get("layers", []):
        layers.append([
            mapgen.Node(
                kind=nd["kind"],
                row=int(nd["row"]),
                col=int(nd["col"]),
                next_indices=list(nd.get("next", [])),
                done=bool(nd.get("done", False)),
            )
            for nd in layer
        ])
    if not layers:
        layers = mapgen.generate_act_map(1, random.Random(data.get("rng_seed", 0)))
    rng = random.Random(data.get("rng_seed", 0))
    try:
        if "rng_state_full" in data:
            rng.setstate(_from_jsonable(data["rng_state_full"]))
        elif "rng_state" in data:
            rng.setstate((data.get("rng_ver", 3), tuple(data.get("rng_state", rng.getstate()[1])), None))
    except Exception:
        rng = random.Random(data.get("rng_seed", 0))
    return RunState(
        player=player,
        act=int(data.get("act", 1)),
        rng_seed=int(data.get("rng_seed", 0)),
        rng=rng,
        layers=layers,
        current_row=int(data.get("current_row", 0)),
        current_col=data.get("current_col"),
        floor=int(data.get("floor", 0)),
        pending_curse_vuln=int(data.get("pending_curse_vuln", 0)),
        game_won=bool(data.get("game_won", False)),
        kills=int(data.get("kills", 0)),
        weapons_found=int(data.get("weapons_found", 0)),
        potions_found=int(data.get("potions_found", 0)),
        endless=bool(data.get("endless", False)) or int(data.get("act", 1)) > content.MAX_ACT,
        pending_souls=int(data.get("pending_souls", 0)),
        pending_spirits=int(data.get("pending_spirits", 0)),
        meta=meta,
    )


def status_text(statuses: Dict[str, int]) -> str:
    parts = [f"{STATUS_NAMES.get(key, key)} {value}" for key, value in statuses.items() if value]
    return " | ".join(parts)


def apply_relic_on_pickup(state: RunState, rid: str) -> Resolution:
    player = state.player
    if rid in player.relics:
        return Resolution(False, [f"Você já possui {content.RELICS.get(rid, {}).get('name', rid)}."])
    player.relics.append(rid)
    messages: List[str] = []
    if rid == "anel_vigor":
        player.max_hp += 8
        player.hp += 8
        messages.append("Anel de Vigor: +8 HP máximo.")
    messages.append(f"Relíquia obtida: {content.RELICS.get(rid, {}).get('name', rid)}.")
    return Resolution(True, messages)


def roll_event(state: RunState) -> Any:
    return content.get_random_event(state.rng)


TREASURE_OPTIONS: Dict[str, str] = {
    "ouro": "Pegar ouro",
    "reliquia": "Pegar relíquia",
    "arma": "Pegar arma",
    "poção": "Pegar poção",
    "seguir": "Seguir viagem",
}


def resolve_treasure(state: RunState, choice: str) -> Resolution:
    escolha = str(choice).strip().lower()
    if escolha in ("gold", "ouro"):
        gold = 60 + state.act * 10 + state.floor * 2
        state.player.gold += gold
        return Resolution(True, [f"Você encontrou {gold} de ouro!"], {"gold": gold})
    if escolha in ("relic", "reliquia", "relíquia"):
        rid = content.random_relic(state.rng, state.player.relics)
        if not rid:
            return resolve_treasure(state, "ouro")
        resolution = apply_relic_on_pickup(state, rid)
        resolution.messages.insert(0, "Você encontrou uma relíquia!")
        return resolution
    if escolha in ("weapon", "arma"):
        weapon = roll_weapon_drop(state)
        if weapon is None:
            return resolve_treasure(state, "ouro")
        return grant_weapon(state, weapon, equip=True)
    if escolha in ("potion", "poção", "pocao"):
        potion = roll_potion_drop(state) or "pocao_cura"
        return grant_potion(state, potion)
    return Resolution(True, ["Você fecha o cofre e segue viagem."])


def resolve_event(state: RunState, option: Dict[str, Any]) -> Resolution:
    player = state.player
    rng = state.rng
    eff = option.get("effect")
    messages: List[str] = []
    sacrificed = 0

    def have_gold(amount: int) -> bool:
        if player.gold < amount:
            messages.append("Ouro insuficiente. Nada acontece.")
            return False
        return True

    if eff == "none":
        messages.append("Você segue seu caminho.")
    elif eff == "heal_pct":
        healed = player.heal(max(1, player.max_hp * int(option["value"]) // 100))
        messages.append(f"Você curou {healed} de HP.")
    elif eff == "heal_flat":
        healed = player.heal(int(option["value"]))
        messages.append(f"Você curou {healed} de HP.")
    elif eff == "sac_gold_maxhp":
        gold = int(option.get("gold", 0))
        if have_gold(gold):
            player.gold -= gold
            value = int(option["value"])
            player.max_hp += value
            player.hp += value
            messages.append(f"Você ganhou {value} de HP máximo.")
    elif eff == "blood_relic":
        sacrificed = player.lose_hp(int(option["value"]))
        rid = content.random_relic(rng, player.relics)
        if rid:
            messages.append(f"Você perdeu {sacrificed} HP e recebeu: {content.RELICS[rid]['name']}.")
            messages.extend(apply_relic_on_pickup(state, rid).messages)
        else:
            player.gold += 50
            messages.append(f"Você perdeu {sacrificed} HP e recebeu 50 ouro.")
    elif eff == "loot_curse":
        gold = int(option.get("gold", 0))
        player.gold += gold
        state.pending_curse_vuln += 2
        messages.append(f"Você ganhou {gold} ouro. Próximo combate: 2 Vulnerável.")
    elif eff == "buy_heal":
        gold = int(option.get("gold", 0))
        if have_gold(gold):
            player.gold -= gold
            healed = player.heal(int(option["value"]))
            messages.append(f"Você curou {healed} de HP.")
    elif eff == "buy_rare_card":
        gold = int(option.get("gold", 0))
        if have_gold(gold):
            player.gold -= gold
            cid = get_class_id(player)
            rares = [c for c in CLASS_POOLS.get(cid, list(CARDS)) if CARDS[c]["rarity"] == "rara"]
            rares = rares or [c for c in CARDS if CARDS[c]["rarity"] == "rara"]
            card = create_card(rng.choice(rares))
            player.deck.append(card)
            messages.append(f"Você recebeu a carta rara {card.name}.")
    elif eff == "help_goblin":
        player.gold += int(option["value"])
        messages.append(f"O goblin agradece e lhe dá {option['value']} ouro.")
    elif eff == "gain_gold":
        player.gold += int(option["value"])
        messages.append(f"Você ganhou {option['value']} ouro.")
    elif eff == "upgrade_random":
        indices = [i for i, card in enumerate(player.deck) if not card.upgraded]
        if indices:
            index = rng.choice(indices)
            old = player.deck[index]
            player.deck[index] = create_card(old.id, upgraded=True)
            messages.append(f"A carta {old.name} foi aprimorada.")
        else:
            player.gold += 20
            messages.append("Nenhuma carta para aprimorar. Você recebe 20 ouro.")
    elif eff == "trap_risk":
        if rng.random() < 0.5:
            messages.append("Você atravessa em segurança.")
        else:
            sacrificed = player.lose_hp(int(option["value"]))
            messages.append(f"Uma armadilha dispara! Você perde {sacrificed} HP.")
    elif eff == "disarm":
        gold = int(option.get("gold", 0))
        player.gold += gold
        sacrificed = player.lose_hp(int(option.get("hp", 0)))
        messages.append(f"Você ganha {gold} ouro, mas perde {sacrificed} HP.")
    elif eff == "gain_maxhp":
        value = int(option["value"])
        player.max_hp += value
        player.hp += value
        messages.append(f"HP máximo aumentado em {value}.")
    elif eff == "spirit_both":
        sacrificed = player.lose_hp(int(option.get("hp", 0)))
        max_hp = int(option.get("maxhp", 0))
        gold = int(option.get("gold", 0))
        player.max_hp += max_hp
        player.hp += max_hp
        player.gold += gold
        messages.append(f"Bênção dupla: +{max_hp} HP máx e +{gold} ouro. Você perdeu {sacrificed} HP.")
    elif eff == "gamble":
        cost = int(option.get("cost", 0))
        if have_gold(cost):
            player.gold -= cost
            if rng.randint(1, 100) <= int(option.get("chance", 50)):
                win = int(option.get("win", 0))
                player.gold += win
                messages.append(f"Você venceu a aposta e ganhou {win} ouro!")
            else:
                messages.append("Você perdeu a aposta.")
    elif eff == "pending_souls":
        value = int(option.get("value", 0))
        state.pending_souls += value
        messages.append(f"Você guardou {value} Almas para o próximo combate.")
    elif eff == "pending_spirits":
        value = int(option.get("value", 0))
        state.pending_spirits += value
        messages.append(f"Você guardou {value} Espíritos para o próximo combate.")
    elif eff == "gain_essence":
        value = int(option.get("value", 0))
        state.meta.essence += value
        messages.append(f"Você ganhou {value} de essência.")
    elif eff == "blood_rare_card":
        sacrificed = player.lose_hp(int(option.get("hp", 0)))
        cid = get_class_id(player)
        rares = [c for c in CLASS_POOLS.get(cid, list(CARDS)) if CARDS[c]["rarity"] == "rara"]
        rares = rares or [c for c in CARDS if CARDS[c]["rarity"] == "rara"]
        card = create_card(rng.choice(rares))
        player.deck.append(card)
        messages.append(f"Você perdeu {sacrificed} HP e recebeu a carta rara {card.name}.")
    elif eff == "buy_weapon":
        gold = int(option.get("gold", 0))
        if have_gold(gold):
            player.gold -= gold
            weapon = roll_weapon_drop(state)
            if weapon:
                messages.extend(grant_weapon(state, weapon, equip=True).messages)
            else:
                player.gold += gold
                messages.append("Nenhuma arma disponível. Seu ouro foi devolvido.")
    elif eff == "gold_for_pending_souls":
        gold = int(option.get("gold", 0))
        if have_gold(gold):
            player.gold -= gold
            value = int(option.get("value", 0))
            state.pending_souls += value
            messages.append(f"Você trocou {gold} ouro por {value} Almas.")
    elif eff == "gain_gold_hp":
        gold = int(option.get("gold", 0))
        sacrificed = player.lose_hp(int(option.get("hp", 0)))
        player.gold += gold
        messages.append(f"Você ganhou {gold} ouro, mas perdeu {sacrificed} HP.")
    elif eff == "maxhp_hp":
        sacrificed = player.lose_hp(int(option.get("hp", 0)))
        value = int(option.get("maxhp", 0))
        player.max_hp += value
        player.hp += value
        messages.append(f"Você perdeu {sacrificed} HP e ganhou {value} de HP máximo.")
    elif eff == "gold_risk":
        if rng.random() < 0.5:
            gold = int(option.get("gold", 0))
            player.gold += gold
            messages.append(f"A sorte sorriu: +{gold} ouro!")
        else:
            sacrificed = player.lose_hp(int(option.get("hp", 0)))
            messages.append(f"A sorte virou: você perdeu {sacrificed} HP.")
    else:
        messages.append("Nada acontece.")
    return Resolution(player.alive, messages, {"sacrificed": sacrificed}, "dead" if not player.alive else "continue")


def build_shop(state: RunState) -> ShopOffer:
    player = state.player
    rng = state.rng
    cid = get_class_id(player)
    discount = 0.8 if "bolsa_mercador" in player.relics else 1.0
    cards = list(get_shop_cards(cid, rng, n=5))
    prices = [max(10, int(card_price(c) * discount)) for c in cards]
    relic = content.random_relic(rng, player.relics)
    weapon = roll_weapon_drop(state, rarity="comum") or roll_weapon_drop(state)
    potion = rng.choice(list(POTIONS)) if POTIONS else None
    return ShopOffer(
        cards=cards,
        prices=prices,
        relic=relic,
        relic_price=int(150 * discount) if relic else 0,
        weapon=weapon,
        weapon_price=int((weapon.price() if weapon else 100) * discount),
        potion=potion,
        potion_price=int((POTIONS[potion]["price"] if potion else 50) * discount),
        remove_price=int(75 * discount),
        heal_price=35,
        heal_amount=int(player.max_hp * 0.25),
    )


def buy_shop_card(state: RunState, offer: ShopOffer, index: int) -> Resolution:
    player = state.player
    card = offer.cards[index] if 0 <= index < len(offer.cards) else None
    price = offer.prices[index] if 0 <= index < len(offer.prices) else 0
    if card is None:
        return Resolution(False, ["Item já vendido."])
    if player.gold < price:
        return Resolution(False, ["Ouro insuficiente."])
    player.gold -= price
    player.deck.append(card.clone())
    offer.cards[index] = None
    return Resolution(True, [f"Você comprou {card.name}."])


def buy_shop_relic(state: RunState, offer: ShopOffer) -> Resolution:
    player = state.player
    if not offer.relic:
        return Resolution(False, ["Relíquia esgotada."])
    if player.gold < offer.relic_price:
        return Resolution(False, ["Ouro insuficiente."])
    player.gold -= offer.relic_price
    rid = offer.relic
    offer.relic = None
    resolution = apply_relic_on_pickup(state, rid)
    resolution.messages.insert(0, f"Você adquiriu {content.RELICS[rid]['name']}.")
    return resolution


def buy_shop_weapon(state: RunState, offer: ShopOffer) -> Resolution:
    player = state.player
    weapon = offer.weapon
    if weapon is None:
        return Resolution(False, ["Arma esgotada."])
    if player.gold < offer.weapon_price:
        return Resolution(False, ["Ouro insuficiente."])
    player.gold -= offer.weapon_price
    offer.weapon = None
    return grant_weapon(state, weapon, equip=False)


def buy_shop_potion(state: RunState, offer: ShopOffer) -> Resolution:
    player = state.player
    if not offer.potion:
        return Resolution(False, ["Poção esgotada."])
    if player.gold < offer.potion_price:
        return Resolution(False, ["Ouro insuficiente."])
    if len(player.potions) >= 3:
        return Resolution(False, ["Você já tem 3 poções."])
    player.gold -= offer.potion_price
    potion_id = offer.potion
    offer.potion = None
    return grant_potion(state, potion_id)


def shop_remove(state: RunState, offer: ShopOffer, index: int) -> Resolution:
    player = state.player
    if player.gold < offer.remove_price:
        return Resolution(False, ["Ouro insuficiente."])
    if not 0 <= index < len(player.deck):
        return Resolution(False, ["Carta inválida."])
    removed = player.deck.pop(index)
    player.gold -= offer.remove_price
    return Resolution(True, [f"Carta removida: {removed.name}."])


def shop_heal(state: RunState, offer: ShopOffer) -> Resolution:
    player = state.player
    if player.gold < offer.heal_price:
        return Resolution(False, ["Ouro insuficiente."])
    if player.hp >= player.max_hp:
        return Resolution(False, ["HP já está cheio."])
    player.gold -= offer.heal_price
    healed = player.heal(offer.heal_amount)
    return Resolution(True, [f"Você curou {healed} HP."])


def rest_heal(state: RunState) -> Resolution:
    player = state.player
    healed = player.heal(max(1, int(player.max_hp * 0.3)))
    return Resolution(True, [f"Você descansou e curou {healed} de HP."])


def upgrade_card(state: RunState, index: Optional[int] = None) -> Resolution:
    player = state.player
    indices = [i for i, card in enumerate(player.deck) if not card.upgraded]
    if not indices:
        return Resolution(False, ["Nenhuma carta disponível para aprimorar."])
    if index is None or index not in indices:
        index = state.rng.choice(indices)
    old = player.deck[index]
    player.deck[index] = create_card(old.id, upgraded=True)
    return Resolution(True, [f"{old.name} foi aprimorada."])


def roll_reward_choices(state: RunState, kind: str = "normal") -> List[Card]:
    cid = get_class_id(state.player)
    choices = get_reward_choices(cid, state.rng, n=3)
    if kind == "boss" and choices:
        rares = [c for c in CLASS_POOLS.get(cid, list(CARDS)) if CARDS[c]["rarity"] == "rara"]
        if rares:
            choices[0] = create_card(state.rng.choice(rares))
    return choices


def take_reward(state: RunState, card: Optional[Card]) -> Resolution:
    if card is None:
        return Resolution(True, ["Você segue sem pegar carta."])
    state.player.deck.append(card)
    return Resolution(True, [f"Você adicionou {card.name} ao seu baralho."])


def elite_relic(state: RunState) -> Resolution:
    rid = content.random_relic(state.rng, state.player.relics)
    if not rid:
        return Resolution(False, ["Não há relíquias novas disponíveis."])
    resolution = apply_relic_on_pickup(state, rid)
    resolution.messages.insert(0, "Relíquia de elite!")
    return resolution


def advance_act(state: RunState) -> Resolution:
    state.act += 1
    if state.act > content.MAX_ACT:
        state.endless = True
        state.meta.record_endless_act(state.act)
    state.floor = 0
    state.layers = mapgen.generate_act_map(state.act, state.rng)
    state.current_row = 0
    state.current_col = None
    player = state.player
    healed = player.heal(max(5, int(player.max_hp * 0.2)))
    messages = [f"Você avança para o Ato {state.act} e recupera {healed} HP."]
    if state.endless:
        messages.append("Modo Infinito ativo: os ciclos continuam além do Ato 5.")
    if "coracao_ferro" in player.relics:
        player.max_hp += 10
        player.hp = min(player.max_hp, player.hp + 10)
        messages.append("Coração de Ferro: +10 HP máximo.")
    return Resolution(True, messages)


def finish_run(state: RunState, outcome: str) -> Resolution:
    if outcome == "won":
        state.game_won = True
    if outcome == "dead":
        state.player.hp = 0
    if state.endless or state.act > content.MAX_ACT:
        state.meta.record_endless_act(state.act)
    award_meta(state.meta, outcome, state.kills, state.weapons_found)
    save.delete_save()
    summary = {
        "outcome": outcome,
        "classe": state.player.char_class,
        "ato": state.act,
        "hp": state.player.hp,
        "max_hp": state.player.max_hp,
        "ouro": state.player.gold,
        "cartas": len(state.player.deck),
        "relinquias": len(state.player.relics),
        "essencia": state.meta.essence,
        "melhor_ato_infinito": state.meta.best_endless_act,
    }
    return Resolution(True, [f"Corrida encerrada: {outcome}."], summary, outcome)


def apply_relics_start_combat(player: Player, enemies: List[Enemy], rng: random.Random, log: List[str]) -> None:
    relics = set(player.relics)
    if "amuleto_forca" in relics:
        player.add_status("forca", 1)
        log.append("Relíquia: Amuleto da Força -> +1 Força.")
    if "cajado_arcano" in relics:
        drawn = player.draw(1, rng)
        log.append(f"Relíquia: Cajado Arcano -> comprou {len(drawn)} carta extra.")
    if "adaga_envenenada" in relics:
        for enemy in enemies:
            enemy.add_status("veneno", 3)
        log.append("Relíquia: Adaga Envenenada -> 3 Veneno em todos.")
    if "escudo_antigo" in relics:
        player.gain_block(6)
        log.append("Relíquia: Escudo Antigo -> +6 Escudo.")
    if "botas_agilidade" in relics:
        drawn = player.draw(1, rng)
        log.append(f"Relíquia: Botas da Agilidade -> comprou {len(drawn)} carta.")
    if "capa_sombras" in relics:
        player.energy += 1
        log.append("Relíquia: Capa das Sombras -> +1 Energia.")
    if "espinhos_malditos" in relics:
        player.add_status("espinhos", 2)
        log.append("Relíquia: Espinhos Malditos -> +2 Espinhos.")
    if "tomo_poder" in relics:
        player.add_status("forca", 2)
        log.append("Relíquia: Tomo do Poder -> +2 Força.")
    if "reliquia_dragao" in relics:
        player.add_status("forca", 2)
        log.append("Relíquia: Relíquia do Dragão -> +2 Força.")
    if "coroa_das_almas" in relics:
        player.add_status("almas", 2)
        log.append("Relíquia: Coroa das Almas -> +2 Almas.")
    if "totem_dos_espiritos" in relics:
        player.add_status("espiritos", 1)
        log.append("Relíquia: Totem dos Espíritos -> +1 Espírito.")
    if "cristal_de_invocacao" in relics:
        player.add_status("espiritos", 2)
        log.append("Relíquia: Cristal de Invocação -> +2 Espíritos.")
    weapon = player.equipped_weapon
    if weapon is not None:
        attack = int(weapon.bonus("attack_bonus", 0) or 0)
        block = int(weapon.bonus("block_bonus", 0) or 0)
        energy = int(weapon.bonus("start_energy", 0) or 0)
        poison = int(weapon.bonus("poison_on_first_hit", 0) or 0)
        souls_inicio = int(weapon.bonus("souls_on_start", 0) or 0)
        espiritos_inicio = int(weapon.bonus("spirits_on_start", 0) or 0)
        if attack:
            player.add_status("forca", attack)
            log.append(f"Arma: {weapon.name} -> +{attack} Força.")
        if block:
            player.gain_block(block)
            log.append(f"Arma: {weapon.name} -> +{block} Escudo.")
        if energy:
            player.energy += energy
            log.append(f"Arma: {weapon.name} -> +{energy} Energia.")
        if poison:
            player.set_status("veneno_primeiro_ataque", 1)
            log.append(f"Arma: {weapon.name} -> veneno no primeiro ataque.")
        if souls_inicio:
            player.add_status("almas", souls_inicio)
            log.append(f"Arma: {weapon.name} -> +{souls_inicio} Almas.")
        if espiritos_inicio:
            player.add_status("espiritos", espiritos_inicio)
            log.append(f"Arma: {weapon.name} -> +{espiritos_inicio} Espíritos.")


def begin_combat(state: RunState, kind: str) -> CombatSetup:
    player = state.player
    rng = state.rng
    enemies = content.spawn_encounter(state.act, kind, rng, floor=state.floor)
    player.reset_for_combat(rng)
    if state.pending_curse_vuln > 0:
        player.add_status("vulneravel", state.pending_curse_vuln)
        state.pending_curse_vuln = 0
    if state.pending_souls > 0:
        player.add_status("almas", state.pending_souls)
        state.pending_souls = 0
    if state.pending_spirits > 0:
        player.add_status("espiritos", state.pending_spirits)
        state.pending_spirits = 0
    for enemy in enemies:
        enemy.choose_intent(rng)
    player.draw(player.draw_per_turn, rng)
    log: List[str] = []
    apply_relics_start_combat(player, enemies, rng, log)
    return CombatSetup(enemies=enemies, log=log)


def resolve_card_play(
    state: RunState,
    setup: CombatSetup,
    hand_index: int,
    target: Optional[Enemy],
) -> Resolution:
    player = state.player
    if hand_index < 0 or hand_index >= len(player.hand):
        return Resolution(False, ["Carta inválida."])
    card = player.hand[hand_index]
    if not card.can_play(player.energy):
        return Resolution(False, ["Energia insuficiente."])
    player.energy -= card.cost
    player.hand.pop(hand_index)
    log: List[str] = [f"Você jogou {card.name}{'+' if card.upgraded else ''}."]
    for effect in card.effects:
        apply_effect(effect, player, setup.enemies, target, state.rng, log)
    if card.exhaust or card.ctype == "poder":
        player.exhaust_pile.append(card)
    else:
        player.discard_pile.append(card)
    setup.log.extend(log)
    return Resolution(True, log, {"card": card})


def end_player_turn_pre(state: RunState, setup: CombatSetup) -> Resolution:
    player = state.player
    log: List[str] = []
    tick_statuses_end_player(player, setup.enemies, log, state.rng)
    player.end_turn()
    setup.log.extend(log)
    return Resolution(player.alive, log)


def run_enemy_phase(state: RunState, setup: CombatSetup) -> Resolution:
    player = state.player
    rng = state.rng
    log: List[str] = []
    for enemy in list(setup.enemies):
        if not enemy.alive:
            continue
        tick_statuses_end_enemy(enemy, log)
        apply_enemy_intent(enemy, player, rng, log)
        if not player.alive:
            break
        enemy.choose_intent(rng)
    if player.alive:
        tick_statuses_start_player(player, log)
    if player.alive and "ampulheta" in player.relics:
        healed = player.heal(3)
        if healed:
            log.append(f"Relíquia: Ampulheta curou {healed} HP.")
    if player.alive:
        player.start_turn(rng)
        espiritos = player.get_status("espiritos")
        if espiritos > 0:
            player.gain_block(espiritos)
            log.append(f"Espíritos protegem você: +{espiritos} Escudo.")
        foco = player.get_status("foco")
        if foco > 0:
            player.energy += foco
            log.append(f"Foco: +{foco} Energia.")
    setup.log.extend(log)
    return Resolution(player.alive, log)


def roll_weapon_drop(state: RunState, rarity: Optional[str] = None) -> Optional[Weapon]:
    rng = state.rng
    if rarity is not None:
        pool = [
            w for w in WEAPONS.values()
            if w.rarity == rarity and w.min_act <= state.act
            and (state.meta.unlocked_legendary or w.rarity != "lendaria")
        ]
        return rng.choice(pool).clone() if pool else None
    return roll_weapon_for_node(state, "normal")


def roll_weapon_for_node(state: RunState, kind: str) -> Optional[Weapon]:
    chance = {"normal": 0.25, "elite": 0.65, "boss": 1.0}.get(kind, 0.25)
    chance += 0.10 * state.meta.upgrades.get("drop", 0)
    if state.rng.random() > chance:
        return None
    pool = [
        w for w in WEAPONS.values()
        if w.min_act <= state.act
        and (state.meta.unlocked_legendary or w.rarity != "lendaria")
    ]
    if not pool:
        return None
    weights = {"comum": 25, "incomum": 40, "rara": 25, "lendaria": 10}
    return state.rng.choices(pool, weights=[weights.get(w.rarity, 0) for w in pool], k=1)[0].clone()


def grant_weapon(state: RunState, weapon: Weapon, equip: bool = False) -> Resolution:
    state.player.weapons.append(weapon.clone())
    state.weapons_found += 1
    state.meta.weapons_found += 1
    if equip:
        equip_weapon(state.player, weapon)
    return Resolution(True, [f"Arma obtida: {weapon.short()}."], {"weapon": weapon})


def grant_potion(state: RunState, potion_id: str) -> Resolution:
    player = state.player
    if potion_id not in POTIONS:
        return Resolution(False, ["Poção desconhecida."])
    if len(player.potions) >= 3:
        return Resolution(False, ["Mochila de poções cheia."])
    player.potions.append(potion_id)
    state.potions_found += 1
    return Resolution(True, [f"Poção obtida: {POTIONS[potion_id]['name']}."])


def roll_potion_drop(state: RunState) -> Optional[str]:
    chance = 0.2 + 0.05 * state.meta.upgrades.get("drop", 0)
    if state.rng.random() > chance:
        return None
    return state.rng.choice(list(POTIONS))


def weapon_upgrade_cost(weapon: Weapon) -> int:
    return 40 + 40 * weapon.upgrade_level


def resolve_weapon_choice(state: RunState, weapon: Weapon, action: str) -> Resolution:
    player = state.player
    if action == "equipar":
        return grant_weapon(state, weapon, equip=True)
    if action == "desmontar":
        value = weapon.salvage_value()
        player.gold += value
        state.weapons_found += 1
        state.meta.weapons_found += 1
        return Resolution(True, [f"Arma desmontada por {value} de ouro."])
    if action == "aprimorar":
        if weapon.upgrade_level >= 3:
            return Resolution(False, ["Esta arma já está no nível máximo."])
        cost = weapon_upgrade_cost(weapon)
        if player.gold < cost:
            return Resolution(False, [f"Ouro insuficiente. Custo: {cost}."])
        player.gold -= cost
        improved = weapon.upgraded()
        return grant_weapon(state, improved, equip=True)
    return grant_weapon(state, weapon, equip=False)


def use_potion(state: RunState, slot: int, setup: Optional[CombatSetup] = None) -> Resolution:
    player = state.player
    if not 0 <= slot < len(player.potions):
        return Resolution(False, ["Slot de poção inválido."])
    potion_id = player.potions.pop(slot)
    potion = POTIONS[potion_id]
    effect = potion["effect"]
    value = int(potion["value"])
    log: List[str] = []
    if effect == "heal":
        log.append(f"Você curou {player.heal(value)} de HP.")
    elif effect == "forca":
        player.add_status("forca", value)
        log.append(f"Você ganhou {value} de Força.")
    elif effect == "energia":
        player.energy += value
        log.append(f"Você ganhou {value} de Energia.")
    elif effect == "escudo":
        player.gain_block(value)
        log.append(f"Você ganhou {value} de Escudo.")
    elif effect == "veneno" and setup is not None:
        for enemy in setup.enemies:
            if enemy.alive:
                enemy.add_status("veneno", value)
        log.append(f"Você aplicou {value} de Veneno em todos os inimigos.")
    else:
        log.append("A poção não teve efeito.")
    log.insert(0, f"Você usou {potion['name']}.")
    if setup is not None:
        setup.log.extend(log)
    return Resolution(True, log, {"potion": potion_id})


def finish_combat(state: RunState, setup: CombatSetup, kind: str) -> Resolution:
    player = state.player
    victory = player.alive and not any(enemy.alive for enemy in setup.enemies)
    if not victory:
        return Resolution(False, ["Derrota em combate."], {"victory": False}, "dead")
    gold = sum(enemy.gold_reward for enemy in setup.enemies)
    if "moeda_sorte" in player.relics:
        gold = int(gold * 1.25)
    player.gold += gold
    if "pedra_vital" in player.relics:
        healed = player.heal(6)
        setup.log.append(f"Relíquia: Pedra Vital curou {healed} HP.")
    state.kills += len(setup.enemies)
    weapon = roll_weapon_for_node(state, kind)
    if kind == "boss":
        for enemy in setup.enemies:
            legendary_id = content.boss_legendary_id(enemy.id)
            if not legendary_id:
                continue
            if any(item.id == legendary_id for item in player.weapons):
                continue
            weapon = create_weapon(legendary_id)
            state.meta.unlocked_legendary = True
            break
    potion = roll_potion_drop(state)
    messages = [f"Vitória! Você ganhou {gold} de ouro."]
    if weapon is not None and weapon.rarity == "lendaria":
        messages.append(f"Arma lendária do chefe: {weapon.name}!")
    if potion and len(player.potions) < 3:
        messages.extend(grant_potion(state, potion).messages)
    return Resolution(True, messages, {"victory": True, "gold": gold, "weapon": weapon, "potion": potion})


def shop_potion_options() -> List[Dict[str, Any]]:
    return [POTIONS[key] for key in POTIONS]


def boss_victory(state: RunState) -> Resolution:
    if state.act < content.MAX_ACT:
        return advance_act(state)
    messages = [
        "Você derrotou a Deusa da Morte e concluiu a campanha de 5 atos!",
        "Deseja encerrar a jornada ou continuar no Modo Infinito?",
    ]
    return Resolution(True, messages, {"endless_offer": True}, "endless_offer")


def help_lines() -> List[str]:
    return [
        "Escolha uma classe: Guerreiro, Mago, Ladino, Guardião, Necromante ou Invocador.",
        "Necromante acumula Almas; Invocador convoca Espíritos que atacam e protegem.",
        "Avance pelo mapa em 5 atos: Combate, Elite, Evento, Descanso, Loja, Tesouro (T) e Chefe.",
        "Todos os chefes têm Fase 2; o Ato 5 termina na Deusa da Morte.",
        "Em combate, jogue cartas usando Energia. Use poções com até 3 slots.",
        "Armas podem ser equipadas, aprimoradas até +3 ou desmontadas por ouro.",
        "Vencer combates dá ouro, cartas, armas e às vezes poções.",
        "Ao vencer o Ato 5, escolha encerrar a jornada ou seguir ao Modo Infinito (Ato 6+).",
        "Multijogador local ou em LAN aceita de 2 a 4 jogadores, com turnos co-op ou PvP.",
        "Status: " + ", ".join(f"{key} ({value})" for key, value in STATUS_NAMES.items()),
    ]
