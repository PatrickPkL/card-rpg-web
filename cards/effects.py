from __future__ import annotations

import random
from typing import Any, Dict, List, Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from entities.combatant import Player, Enemy, Combatant
    from cards.base import Card


def calc_damage(source: "Combatant", base: int, rng: Optional[random.Random] = None) -> int:
    dmg = base + source.get_status("forca")
    if source.get_status("fraqueza") > 0:
        dmg = (dmg * 3) // 4
    if rng is not None and hasattr(source, "equipped_weapon"):
        weapon = getattr(source, "equipped_weapon")
        if weapon is not None:
            chance = float(weapon.bonus("crit_chance", 0) or 0)
            if chance > 0 and rng.random() < chance:
                dmg *= 2
    return max(0, dmg)


def _targets_for(effect: Dict[str, Any], player: "Player", enemies: List["Enemy"], target: Optional["Enemy"]) -> List["Enemy"]:
    if effect.get("hits_all") or effect.get("_all"):
        return [e for e in enemies if e.alive]
    if target and target.alive:
        return [target]
    alive = [e for e in enemies if e.alive]
    return alive[:1]


def gain_souls(player: "Player", amount: int, log: List[str]) -> int:
    if amount <= 0:
        return 0
    total = min(10, player.get_status("almas") + amount)
    ganho = total - player.get_status("almas")
    if ganho > 0:
        player.set_status("almas", total)
        log.append(f"Você ganhou {ganho} Alma(s).")
    return ganho


def spend_souls(player: "Player", amount: int) -> int:
    if amount <= 0:
        return 0
    disponiveis = player.get_status("almas")
    gastos = min(disponiveis, amount)
    if gastos > 0:
        player.add_status("almas", -gastos)
    return gastos


def gain_spirits(player: "Player", amount: int, log: List[str]) -> int:
    if amount <= 0:
        return 0
    bonus = 0
    weapon = getattr(player, "equipped_weapon", None)
    if weapon is not None:
        bonus = int(weapon.bonus("spirit_bonus", 0) or 0)
    total = min(10, player.get_status("espiritos") + amount + bonus)
    ganho = total - player.get_status("espiritos")
    if ganho > 0:
        player.set_status("espiritos", total)
        log.append(f"Você invocou {ganho} Espírito(s).")
    return ganho


def _player_hit(
    player: "Player",
    target: "Enemy",
    value: int,
    rng: random.Random,
    log: List[str],
    label: str,
    ignore_vulnerable: bool = False,
) -> int:
    if not target.alive:
        return 0
    dmg = calc_damage(player, value, rng)
    before = target.hp
    dealt = target.take_damage(dmg, ignore_vulnerable=ignore_vulnerable)
    log.append(f"{label}: {dealt} de dano a {target.name}.")
    if target.alive:
        target.check_phase2(log)
    if dealt > 0:
        _on_player_attack(player, target, dealt, rng, log)
    if before > 0 and not target.alive:
        log.append(f"{target.name} foi derrotado!")
    if not target.alive:
        _on_enemy_killed(player, target, log)
    return dealt


def apply_effect(
    effect: Dict[str, Any],
    player: "Player",
    enemies: List["Enemy"],
    target: Optional["Enemy"],
    rng: random.Random,
    log: List[str],
    context: Optional[Dict[str, Any]] = None,
) -> None:
    et = effect.get("type")
    val = int(effect.get("value", 0))
    alive_enemies = [e for e in enemies if e.alive]

    if et == "damage":
        for alvo in _targets_for(effect, player, enemies, target):
            _player_hit(player, alvo, val, rng, log, "Você causou")

    elif et == "damage_all":
        for e in alive_enemies:
            _player_hit(player, e, val, rng, log, "Você causou")

    elif et == "block":
        gained = player.gain_block(val)
        log.append(f"Você ganhou {gained} de Escudo.")

    elif et == "draw":
        drawn = player.draw(val, rng)
        log.append(f"Você comprou {len(drawn)} carta(s).")

    elif et == "gain_energy":
        player.energy += val
        log.append(f"Você ganhou {val} de Energia.")

    elif et == "heal":
        healed = player.heal(val)
        log.append(f"Você curou {healed} de HP.")

    elif et == "lose_hp":
        lost = player.lose_hp(val)
        log.append(f"Você perdeu {lost} de HP.")

    elif et == "apply_status":
        status = effect.get("status", "")
        tgt = effect.get("target", "enemy")
        if tgt == "self":
            player.add_status(status, val)
            log.append(f"Você recebeu {status} {val}.")
        elif tgt == "enemy":
            if target and target.alive:
                target.add_status(status, val)
                log.append(f"{target.name} recebeu {status} {val}.")
            elif alive_enemies:
                alive_enemies[0].add_status(status, val)
                log.append(f"{alive_enemies[0].name} recebeu {status} {val}.")
        elif tgt == "all_enemies":
            for e in alive_enemies:
                e.add_status(status, val)
                log.append(f"{e.name} recebeu {status} {val}.")

    elif et == "damage_per_strike":
        hits = int(effect.get("hits", 1))
        for alvo in _targets_for(effect, player, enemies, target):
            for hit in range(hits):
                if not alvo.alive:
                    break
                _player_hit(player, alvo, val, rng, log, f"Golpe {hit + 1}")

    elif et == "block_per_enemy":
        count = len(alive_enemies) or 1
        gained = player.gain_block(val * count)
        log.append(f"Você ganhou {gained} de Escudo.")

    elif et == "if_target_vulnerable_bonus":
        if target and target.alive:
            vulnerable = target.get_status("vulneravel") > 0
            if vulnerable:
                bonus = int(effect.get("bonus", 0))
                _player_hit(player, target, val + bonus, rng, log, "Golpe oportunista", ignore_vulnerable=True)
            else:
                _player_hit(player, target, val, rng, log, "Você causou")

    elif et == "damage_equal_block":
        if target and target.alive:
            _player_hit(player, target, player.block(), rng, log, "Investida com escudo")

    elif et == "draw_if_kill_energy":
        if target and target.alive:
            dealt = _player_hit(player, target, val, rng, log, "Você causou")
            if dealt and not target.alive:
                player.energy += 1
                log.append("Você ganhou 1 Energia.")

    elif et == "block_and_draw":
        player.gain_block(val)
        drawn = player.draw(int(effect.get("draw", 1)), rng)
        log.append(f"Você ganhou {val} Escudo e comprou {len(drawn)} carta(s).")

    elif et == "add_temp_card_hand":
        log.append("Uma carta etérea surge em sua mão.")

    elif et == "souls_gain":
        gain_souls(player, val, log)

    elif et == "souls_spend_damage":
        gastos = spend_souls(player, int(effect.get("max_souls", val)))
        dano = int(effect.get("base", 0)) + gastos * int(effect.get("per_soul", 2))
        if gastos > 0:
            log.append(f"Você consumiu {gastos} Alma(s).")
        for alvo in _targets_for(effect, player, enemies, target):
            _player_hit(player, alvo, dano, rng, log, "Drenagem de Almas")

    elif et == "block_per_spirit":
        ganho = player.gain_block(player.get_status("espiritos") * val)
        log.append(f"Você ganhou {ganho} de Escudo.")

    elif et == "summon_spirit":
        gain_spirits(player, val, log)

    elif et == "spirit_strike":
        espiritos = player.get_status("espiritos")
        usados = min(espiritos, int(effect.get("max_spirits", val)))
        if usados > 0:
            player.add_status("espiritos", -usados)
        dano = int(effect.get("base", 0)) + usados * int(effect.get("per_spirit", 3))
        if usados > 0:
            log.append(f"{usados} Espírito(s) avançam.")
        for alvo in _targets_for(effect, player, enemies, target):
            _player_hit(player, alvo, dano, rng, log, "Investida Espiritual")

    elif et == "retain_block":
        player.add_status("retenção", 1)
        log.append("Você manterá seu Escudo neste turno.")


def _on_enemy_killed(player: "Player", target: "Enemy", log: List[str]) -> None:
    ganho = 0
    classe = str(getattr(player, "class_id", "") or "").lower()
    nome_classe = str(getattr(player, "char_class", "") or "").lower()
    if classe == "necromante" or nome_classe == "necromante":
        ganho += 1
    if "amuleto_da_colheita" in getattr(player, "relics", []):
        ganho += 1
    arma = getattr(player, "equipped_weapon", None)
    if arma is not None:
        ganho += int(arma.bonus("souls_on_kill", 0) or 0)
    if ganho > 0:
        gain_souls(player, ganho, log)


def _on_player_attack(player: "Player", target: "Enemy", dealt: int, rng: random.Random, log: List[str]) -> None:
    if dealt <= 0:
        return
    arma = getattr(player, "equipped_weapon", None)
    if arma is not None:
        veneno = int(arma.bonus("poison_on_first_hit", 0) or 0)
        if veneno > 0 and player.get_status("veneno_primeiro_ataque") > 0:
            if target.alive:
                target.add_status("veneno", veneno)
                log.append(f"  -> {arma.name} aplicou {veneno} de Veneno.")
            player.set_status("veneno_primeiro_ataque", 0)
        if not target.alive:
            roubo = int(arma.bonus("lifesteal_on_kill", 0) or 0)
            if roubo > 0:
                cura = player.heal(roubo)
                if cura:
                    log.append(f"  -> {arma.name} curou {cura} de HP.")
    av = player.get_status("arte_veneno")
    if av > 0 and target.alive:
        target.add_status("veneno", av)
        log.append(f"  -> {target.name} recebeu {av} de Veneno (Arte do Veneno).")
    th = target.get_status("espinhos")
    if th > 0:
        r = player.take_damage(th)
        if r > 0:
            log.append(f"  -> Espinhos causaram {r} de dano a você.")


def _enemy_hit(enemy: "Enemy", player: "Player", value: int, rng: random.Random, log: List[str], label: str) -> int:
    dmg = calc_damage(enemy, value, rng)
    dealt = player.take_damage(dmg)
    log.append(f"{label}: {dealt} de dano.")
    th = player.get_status("espinhos")
    if th > 0 and dealt > 0 and enemy.alive:
        rd = enemy.take_damage(th)
        if rd > 0:
            log.append(f"  -> Espinhos causaram {rd} de dano a {enemy.name}.")
    return dealt


def apply_enemy_intent(enemy: "Enemy", player: "Player", rng: random.Random, log: List[str]) -> None:
    intent = enemy.current_intent or {"type": "wait", "text": "espera"}
    it = intent.get("type")
    val = int(intent.get("value", 0))
    if not enemy.alive:
        return

    if it == "attack":
        _enemy_hit(enemy, player, val, rng, log, f"{enemy.name} ataca")
    elif it == "attack_multi":
        hits = int(intent.get("hits", 2))
        total = 0
        for _ in range(hits):
            if not player.alive:
                break
            total += _enemy_hit(enemy, player, val, rng, log, f"{enemy.name} ataca")
        log.append(f"{enemy.name} ataca {hits}x e causa {total} de dano total.")
    elif it == "defend":
        enemy.gain_block(val)
        log.append(f"{enemy.name} ganha {val} de Escudo.")
    elif it == "buff":
        status = intent.get("status", "forca")
        enemy.add_status(status, val)
        log.append(f"{enemy.name} ganha {status} {val}.")
    elif it == "debuff":
        status = intent.get("status", "vulneravel")
        player.add_status(status, val)
        log.append(f"{enemy.name} aplica {status} {val} em você.")
    elif it == "attack_debuff":
        _enemy_hit(enemy, player, val, rng, log, f"{enemy.name} ataca")
        status = intent.get("status", "vulneravel")
        sval = int(intent.get("status_value", 1))
        player.add_status(status, sval)
        log.append(f"{enemy.name} aplica {status} {sval}.")
    elif it == "attack_defend":
        _enemy_hit(enemy, player, val, rng, log, f"{enemy.name} ataca")
        bval = int(intent.get("block", 5))
        enemy.gain_block(bval)
        log.append(f"{enemy.name} ganha {bval} de Escudo!")
    elif it == "poison":
        player.add_status("veneno", val)
        log.append(f"{enemy.name} envenena você com {val} de Veneno!")
    elif it == "heal":
        healed = enemy.heal(val)
        log.append(f"{enemy.name} recupera {healed} de HP.")
    elif it == "summon":
        reforcos = max(1, val)
        enemy.add_status("forca", reforcos)
        log.append(f"{enemy.name} invoca reforços e ganha {reforcos} de Força.")
    elif it == "drain":
        drenado = _enemy_hit(enemy, player, val, rng, log, f"{enemy.name} drena")
        cura = enemy.heal(drenado)
        if cura > 0:
            log.append(f"{enemy.name} recupera {cura} de HP com a drenagem.")
    elif it == "shield_buff":
        bval = int(intent.get("block", val))
        sval = int(intent.get("status_value", 1))
        enemy.gain_block(bval)
        enemy.add_status("forca", sval)
        log.append(f"{enemy.name} ganha {bval} de Escudo e {sval} de Força.")
    elif it == "wait":
        log.append(f"{enemy.name} observa cautelosamente.")
    else:
        log.append(f"{enemy.name} hesita.")


def tick_statuses_end_player(
    player: "Player", enemies: List["Enemy"], log: List[str], rng: Optional[random.Random] = None
) -> None:
    rolagem = rng or random.Random()
    for e in enemies:
        if not e.alive:
            continue
        p = e.get_status("veneno")
        if p > 0:
            e.lose_hp(p)
            e.add_status("veneno", -1)
            log.append(f"{e.name} sofre {p} de Veneno.")
            if e.alive:
                e.check_phase2(log)
            if not e.alive:
                log.append(f"{e.name} sucumbiu ao veneno!")
                _on_enemy_killed(player, e, log)
    espiritos = player.get_status("espiritos")
    if espiritos > 0:
        vivos = [e for e in enemies if e.alive]
        if vivos:
            for indice in range(espiritos):
                alvo = vivos[indice % len(vivos)]
                _player_hit(player, alvo, 2, rolagem, log, f"Espírito {indice + 1}")
    rg = player.get_status("regeneracao")
    if rg > 0:
        healed = player.heal(rg)
        if healed:
            log.append(f"Regeneração curou {healed} de HP.")


def tick_statuses_start_enemy(enemy: "Enemy", player: "Player", log: List[str]) -> None:
    return None


def tick_statuses_start_player(player: "Player", log: List[str]) -> None:
    p = player.get_status("veneno")
    if p > 0:
        lost = player.lose_hp(p)
        player.add_status("veneno", -1)
        log.append(f"Você sofre {lost} de Veneno.")
    for s in ("vulneravel", "fraqueza"):
        v = player.get_status(s)
        if v > 0:
            player.add_status(s, -1)


def tick_statuses_end_enemy(enemy: "Enemy", log: List[str]) -> None:
    if not enemy.alive:
        return
    escudo = enemy.block()
    if escudo > 0:
        enemy.set_status("escudo", 0)
        log.append(f"Escudo de {enemy.name} se desfez.")
    for s in ("vulneravel", "fraqueza"):
        v = enemy.get_status(s)
        if v > 0:
            enemy.add_status(s, -1)
