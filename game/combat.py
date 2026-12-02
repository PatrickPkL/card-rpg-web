from __future__ import annotations

import random
from typing import Any, List, Optional, Tuple

from entities.combatant import Enemy, Player
from game import services
from ui import terminal as ui


apply_relics_start_combat = services.apply_relics_start_combat


def render_combat(player: Player, enemies: List[Enemy], log: List[str]) -> None:
    ui.clear()
    ui.print_header("COMBATE")
    status = services.status_text(player.statuses)
    relics = ", ".join(player.relics) if player.relics else "-"
    weapon = player.equipped_weapon.short() if player.equipped_weapon else "-"
    print(f"Você ({player.char_class}): HP {player.hp}/{player.max_hp} | Energia {player.energy}/{player.max_energy} | Ouro {player.gold}")
    print(f"Arma: {weapon}")
    print(f"Poções: {', '.join(services.POTIONS[p]['name'] for p in player.potions) if player.potions else '-'}")
    if status:
        print(f"  Status: {status}")
    print(f"  Relíquias: {relics}")
    print(f"  Baralho: compra {len(player.draw_pile)} / descarte {len(player.discard_pile)} / exausto {len(player.exhaust_pile)}")
    print(ui.line())
    print("Inimigos:")
    for index, enemy in enumerate(enemies, 1):
        if enemy.alive:
            enemy_status = services.status_text(enemy.statuses)
            extra = f" | {enemy_status}" if enemy_status else ""
            print(f"  {index}) {enemy.name} - HP {enemy.hp}/{enemy.max_hp}{extra}")
            print(f"     Intenção: {enemy.intent_text()}")
        else:
            print(f"  {index}) {enemy.name} - DERROTADO")
    print(ui.line())
    print("Mão:")
    if not player.hand:
        print("  (vazia)")
    else:
        for index, card in enumerate(player.hand, 1):
            playable = "OK" if card.can_play(player.energy) else "sem energia"
            print(f"  {index}) {card.short()}  [{playable}]")
    print(ui.line())
    if log:
        print("Log recente:")
        for entry in log[-8:]:
            print(f"  - {entry}")
        print(ui.line())


def choose_enemy_target(enemies: List[Enemy]) -> Optional[Enemy]:
    alive = [enemy for enemy in enemies if enemy.alive]
    if not alive:
        return None
    if len(alive) == 1:
        return alive[0]
    index = ui.choose("Alvo> ", [f"{e.name} (HP {e.hp}/{e.max_hp})" for e in alive], allow_back=True)
    return None if index == -1 else alive[index]


def _weapon_reward(state: services.RunState, weapon: Any) -> None:
    ui.clear()
    ui.print_header("ARMA ENCONTRADA!")
    print(weapon.short())
    print(f"Raridade: {weapon.rarity} | Afinidade: {weapon.class_affinity}")
    print(weapon.description)
    actions = [
        "Equipar",
        f"Aprimorar para +{weapon.upgrade_level + 1} ({services.weapon_upgrade_cost(weapon)} ouro)",
        f"Desmontar ({weapon.salvage_value()} ouro)",
        "Guardar no arsenal",
    ]
    action_index = ui.choose("O que fazer? ", actions)
    action = ["equipar", "aprimorar", "desmontar", "guardar"][action_index]
    resolution = services.resolve_weapon_choice(state, weapon, action)
    for message in resolution.messages:
        print(message)
    ui.pause()


def _weapon_menu(state: services.RunState) -> None:
    player = state.player
    if not player.weapons:
        print("Nenhuma arma no arsenal.")
        ui.pause()
        return
    index = ui.choose("Arma> ", [w.short() for w in player.weapons], allow_back=True)
    if index == -1:
        return
    weapon = player.weapons[index]
    actions = ["Equipar", f"Aprimorar ({services.weapon_upgrade_cost(weapon)} ouro)", f"Desmontar ({weapon.salvage_value()} ouro)"]
    action_index = ui.choose("Ação> ", actions, allow_back=True)
    if action_index == -1:
        return
    action = ["equipar", "aprimorar", "desmontar"][action_index]
    resolution = services.resolve_weapon_choice(state, weapon, action)
    for message in resolution.messages:
        print(message)
    ui.pause()


def _potion_menu(state: services.RunState, setup: services.CombatSetup) -> None:
    player = state.player
    if not player.potions:
        print("Você não tem poções.")
        ui.pause()
        return
    options = [f"{services.POTIONS[p]['name']} - {services.POTIONS[p]['description']}" for p in player.potions]
    index = ui.choose("Usar> ", options, allow_back=True)
    if index == -1:
        return
    resolution = services.use_potion(state, index, setup)
    for message in resolution.messages:
        print(message)
    ui.pause()


def _normalize_args(
    state_or_player: Any,
    setup_or_enemies: Any,
    rng: Optional[random.Random],
    floor: int,
) -> Tuple[services.RunState, services.CombatSetup, str]:
    if isinstance(state_or_player, services.RunState):
        state = state_or_player
        if isinstance(setup_or_enemies, services.CombatSetup):
            return state, setup_or_enemies, "normal"
        kind = setup_or_enemies if isinstance(setup_or_enemies, str) else "normal"
        return state, services.begin_combat(state, kind), kind
    player = state_or_player
    generator = rng or random.Random()
    state = services.RunState(
        player=player,
        act=1,
        rng_seed=0,
        rng=generator,
        layers=[],
        current_row=0,
        current_col=None,
        floor=floor,
    )
    setup = services.CombatSetup(enemies=list(setup_or_enemies or []), log=[])
    player.reset_for_combat(generator)
    for enemy in setup.enemies:
        enemy.choose_intent(generator)
    player.draw(player.draw_per_turn, generator)
    services.apply_relics_start_combat(player, setup.enemies, generator, setup.log)
    return state, setup, "normal"


def run_combat(
    state_or_player: Any,
    setup_or_enemies: Any = None,
    rng: Optional[random.Random] = None,
    floor: int = 0,
) -> Tuple[bool, int, List[str]]:
    state, setup, kind = _normalize_args(state_or_player, setup_or_enemies, rng, floor)
    player = state.player
    turn = 1
    while player.alive and any(enemy.alive for enemy in setup.enemies):
        render_combat(player, setup.enemies, setup.log)
        print("Ações: número da carta, 'f' fim do turno, 'p' poção, 'a' arsenal, 'i' info, 'd' desistir")
        try:
            command = input("> ").strip().lower()
        except EOFError:
            command = "f"
        if command == "f":
            pass
        elif command == "d":
            player.hp = 0
            setup.log.append("Você desistiu da batalha.")
            break
        elif command == "i":
            render_combat(player, setup.enemies, setup.log)
            print("Suas cartas no baralho:")
            for card in player.deck:
                print(" -", card.short())
            ui.pause()
            continue
        elif command == "p":
            _potion_menu(state, setup)
            continue
        elif command == "a":
            _weapon_menu(state)
            continue
        elif command.isdigit():
            index = int(command) - 1
            if not 0 <= index < len(player.hand):
                setup.log.append("Índice de carta inválido.")
                ui.pause()
                continue
            card = player.hand[index]
            if not card.can_play(player.energy):
                setup.log.append("Energia insuficiente para essa carta.")
                ui.pause()
                continue
            alive = [enemy for enemy in setup.enemies if enemy.alive]
            target = None
            if card.target == "inimigo":
                target = choose_enemy_target(setup.enemies)
                if target is None:
                    setup.log.append("Jogada cancelada.")
                    ui.pause()
                    continue
            elif card.target != "todos_inimigos":
                target = alive[0] if alive else None
            resolution = services.resolve_card_play(state, setup, index, target)
            if not resolution.ok:
                for message in resolution.messages:
                    print(message)
                ui.pause()
        else:
            setup.log.append("Comando inválido.")
            ui.pause()
            continue

        if not player.alive or not any(enemy.alive for enemy in setup.enemies):
            break
        services.end_player_turn_pre(state, setup)
        if not player.alive:
            break
        services.run_enemy_phase(state, setup)
        turn += 1

    result = services.finish_combat(state, setup, kind)
    render_combat(player, setup.enemies, setup.log)
    for message in result.messages:
        print(message)
    if result.ok and result.payload and result.payload.get("victory"):
        weapon = result.payload.get("weapon")
        if weapon is not None:
            _weapon_reward(state, weapon)
    else:
        print("DERROTA... Você caiu em combate.")
    ui.pause()
    return result.ok and bool(result.payload and result.payload.get("victory")), int(result.payload.get("gold", 0)) if result.payload else 0, setup.log
