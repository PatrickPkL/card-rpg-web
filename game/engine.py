from __future__ import annotations

from typing import Any, Dict, List, Optional

from cards.base import Card
from entities.combatant import Player
from entities.classes import list_classes
from game import combat, mapgen, multiplayer, save, services
from game.services import RunState
from ui import terminal as ui


def new_player(class_id: str) -> Player:
    return services.new_player(class_id)


def choose_class() -> Optional[Any]:
    ui.clear()
    ui.print_header("NOVA JORNADA - Escolha sua Classe")
    classes = list_classes()
    opts = [f"{c.name} (HP {c.max_hp}, Energia {c.max_energy}, Ouro {c.gold}) - {c.description}" for c in classes]
    idx = ui.choose("Classe> ", opts)
    if idx < 0:
        return None
    return classes[idx]


class_select = choose_class


def _announce_class(chosen: Any, state: RunState) -> None:
    print(f"\nVocê escolheu: {chosen.name}")
    print(f"Relíquia inicial: {services.content.RELICS[chosen.start_relic]['name']}")
    if state.player.equipped_weapon:
        print(f"Arma inicial: {state.player.equipped_weapon.short()}")
    ui.pause("Pressione Enter para iniciar a aventura...")


def start_new_run(seed: Optional[int] = None, act: int = 1) -> Optional[RunState]:
    chosen = choose_class()
    if chosen is None:
        return None
    ato = max(1, int(act))
    state = services.create_run(chosen.id, seed=seed, act=ato, endless=ato > services.content.MAX_ACT)
    _announce_class(chosen, state)
    return state


def start_endless_run(seed: Optional[int] = None) -> Optional[RunState]:
    chosen = choose_class()
    if chosen is None:
        return None
    state = services.create_endless_run(seed=seed, class_id=chosen.id)
    _announce_class(chosen, state)
    return state


def get_class_id(player: Player) -> str:
    return services.get_class_id(player)


def show_deck(player: Player, state: Optional[RunState] = None) -> None:
    ui.clear()
    ui.print_header("SEU BARALHO")
    print(f"Cartas ({len(player.deck)}):")
    for i, c in enumerate(player.deck, 1):
        print(f"  {i}. {c.short()} [{c.rarity}]")
    print(ui.line())
    print(f"Arma equipada: {player.equipped_weapon.short() if player.equipped_weapon else '-'}")
    print(f"Poções: {', '.join(services.POTIONS[p]['name'] for p in player.potions) if player.potions else '-'}")
    print("Relíquias:")
    for rid in player.relics:
        relic = services.content.RELICS.get(rid)
        print(f"  - {relic['name']}: {relic['desc']}" if relic else f"  - {rid}")
    if state is not None:
        print(ui.line())
        print(f"Meta: Essência {state.meta.essence} | Vitórias {state.meta.wins} | Armas encontradas {state.meta.weapons_found}")
    ui.pause()


def reward_screen(state: RunState, kind: str = "normal") -> None:
    choices = services.roll_reward_choices(state, kind)
    ui.clear()
    ui.print_header("RECOMPENSA - Escolha uma Carta")
    opts = [f"{c.short()} [{c.rarity}] - {c.description}" for c in choices]
    opts.append("Pular (não pegar carta)")
    idx = ui.choose("Escolha> ", opts)
    card = choices[idx] if 0 <= idx < len(choices) else None
    messages = services.take_reward(state, card).messages
    for message in messages:
        print(message)
    ui.pause()


def upgrade_card_menu(player_or_state: Any) -> None:
    player = player_or_state.player if hasattr(player_or_state, "player") else player_or_state
    state = player_or_state if hasattr(player_or_state, "player") else None
    indices = [i for i, c in enumerate(player.deck) if not c.upgraded]
    if not indices:
        print("Nenhuma carta disponível para aprimorar.")
        ui.pause()
        return
    ui.clear()
    ui.print_header("APRIMORAR CARTA")
    opts = [f"{player.deck[i].short()} -> melhorada" for i in indices]
    idx = ui.choose("Carta> ", opts, allow_back=True)
    if idx == -1:
        return
    if state is not None:
        messages = services.upgrade_card(state, indices[idx]).messages
    else:
        old = player.deck[indices[idx]]
        player.deck[indices[idx]] = services.create_card(old.id, upgraded=True)
        messages = [f"{old.name} foi aprimorada."]
    for message in messages:
        print(message)
    ui.pause()


def rest_site(state: RunState) -> None:
    player = state.player
    while True:
        ui.clear()
        ui.print_header("FOGUEIRA / DESCANSO")
        print(f"HP: {player.hp}/{player.max_hp}")
        opts = [
            f"Descansar (curar {max(1, int(player.max_hp * 0.3))} HP)",
            "Aprimorar uma carta do baralho",
            "Ver baralho/relíquias",
            "Voltar ao mapa",
        ]
        idx = ui.choose("Ação> ", opts)
        if idx == 0:
            for message in services.rest_heal(state).messages:
                print(message)
            ui.pause()
            return
        if idx == 1:
            upgrade_card_menu(state)
        elif idx == 2:
            show_deck(player, state)
        else:
            return


def shop_site(state: RunState) -> None:
    player = state.player
    offer = services.build_shop(state)
    while True:
        ui.clear()
        ui.print_header(f"LOJA - Ouro: {player.gold}")
        opts: List[str] = []
        mapping: List[Any] = []
        for index, card in enumerate(offer.cards):
            opts.append(f"Carta: {card.short()} [{card.rarity}] - {offer.prices[index]} ouro" if card else "(vendido)")
            mapping.append(("card", index))
        opts.append(f"Relíquia: {services.content.RELICS[offer.relic]['name']} - {offer.relic_price} ouro" if offer.relic else "Relíquia: (esgotada)")
        mapping.append(("relic", None))
        opts.append(f"Arma: {offer.weapon.short()} - {offer.weapon_price} ouro" if offer.weapon else "Arma: (esgotada)")
        mapping.append(("weapon", None))
        opts.append(f"Poção: {services.POTIONS[offer.potion]['name']} - {offer.potion_price} ouro" if offer.potion else "Poção: (esgotada)")
        mapping.append(("potion", None))
        opts.append(f"Remover uma carta do baralho - {offer.remove_price} ouro")
        mapping.append(("remove", None))
        opts.append(f"Curar {offer.heal_amount} HP - {offer.heal_price} ouro")
        mapping.append(("heal", None))
        opts.append("Sair da loja")
        mapping.append(("exit", None))

        idx = ui.choose("Comprar> ", opts)
        kind, value = mapping[idx]
        if kind == "exit":
            return
        if kind == "card":
            resolution = services.buy_shop_card(state, offer, value)
        elif kind == "relic":
            resolution = services.buy_shop_relic(state, offer)
        elif kind == "weapon":
            resolution = services.buy_shop_weapon(state, offer)
        elif kind == "potion":
            resolution = services.buy_shop_potion(state, offer)
        elif kind == "remove":
            ui.clear()
            ui.print_header("REMOVER CARTA")
            card_opts = [c.short() for c in player.deck]
            ri = ui.choose("Remover> ", card_opts, allow_back=True)
            if ri == -1:
                continue
            resolution = services.shop_remove(state, offer, ri)
        else:
            resolution = services.shop_heal(state, offer)
        for message in resolution.messages:
            print(message)
        ui.pause()


def event_site(state: RunState) -> None:
    ev = services.roll_event(state)
    ui.clear()
    ui.print_header(f"EVENTO: {ev.name}")
    print(ev.text)
    print()
    idx = ui.choose("Escolha> ", [option["label"] for option in ev.options])
    resolution = services.resolve_event(state, ev.options[idx])
    for message in resolution.messages:
        print(message)
    ui.pause()


def weapon_menu(state: RunState) -> None:
    player = state.player
    while True:
        ui.clear()
        ui.print_header("ARSENAL")
        equipped = player.equipped_weapon
        print(f"Equipada: {equipped.short() if equipped else '-'}")
        for i, weapon in enumerate(player.weapons, 1):
            print(f"  {i}) {weapon.short()} - {weapon.description}")
        opts = ["Equipar/Aprimorar/Desmontar uma arma", "Usar poção", "Voltar"]
        idx = ui.choose("Ação> ", opts)
        if idx == 2:
            return
        if idx == 1:
            potion_menu(state)
            continue
        if not player.weapons:
            print("Nenhuma arma no arsenal.")
            ui.pause()
            continue
        wi = ui.choose("Arma> ", [w.short() for w in player.weapons], allow_back=True)
        if wi == -1:
            continue
        weapon = player.weapons[wi]
        actions = ["Equipar", f"Aprimorar ({services.weapon_upgrade_cost(weapon)} ouro)", f"Desmontar ({weapon.salvage_value()} ouro)", "Voltar"]
        ai = ui.choose("Ação> ", actions, allow_back=True)
        if ai == -1 or ai == 3:
            continue
        resolution = services.resolve_weapon_choice(state, weapon, ["equipar", "aprimorar", "desmontar"][ai])
        for message in resolution.messages:
            print(message)
        ui.pause()


def potion_menu(state: RunState) -> None:
    player = state.player
    if not player.potions:
        print("Você não tem poções.")
        ui.pause()
        return
    ui.clear()
    ui.print_header("POÇÕES")
    opts = [f"{services.POTIONS[p]['name']} - {services.POTIONS[p]['description']}" for p in player.potions]
    idx = ui.choose("Usar> ", opts, allow_back=True)
    if idx == -1:
        return
    resolution = services.use_potion(state, idx)
    for message in resolution.messages:
        print(message)
    ui.pause()


def weapon_reward_menu(state: RunState, weapon: Any) -> None:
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
    idx = ui.choose("O que fazer? ", actions)
    action = ["equipar", "aprimorar", "desmontar", "guardar"][idx]
    resolution = services.resolve_weapon_choice(state, weapon, action)
    for message in resolution.messages:
        print(message)
    ui.pause()


def combat_node(state: RunState, kind: str) -> bool:
    setup = services.begin_combat(state, kind)
    ui.clear()
    title = {"normal": "COMBATE", "elite": "COMBATE DE ELITE", "boss": "CHEFE DO ATO"}.get(kind, "COMBATE")
    ui.print_header(title)
    print("Inimigos:")
    for enemy in setup.enemies:
        print(f" - {enemy.name} (HP {enemy.max_hp})")
    ui.pause("Prepare-se! Enter para iniciar...")
    victory, gold, _ = combat.run_combat(state, setup)
    if victory:
        print(f"Recompensa de combate: {gold} de ouro.")
    return victory


def combat_loop(state: RunState, kind: str = "normal") -> bool:
    return combat_node(state, kind)


def treasure_site(state: RunState) -> None:
    choices = ["ouro", "reliquia", "arma", "poção", "seguir"]
    ui.clear()
    ui.print_header("TESOURO")
    print("Você encontra um baú esquecido pelo tempo. Escolha um tesouro!")
    idx = ui.choose("Escolha> ", [services.TREASURE_OPTIONS[key] for key in choices])
    resolution = services.resolve_treasure(state, choices[idx])
    for message in resolution.messages:
        print(message)
    ui.pause()


def handle_node(state: RunState, node: mapgen.Node) -> bool:
    node.done = True
    kind = node.kind
    if kind == mapgen.NODE_COMBAT:
        ok = combat_node(state, "normal")
        if ok:
            reward_screen(state, "normal")
        return ok
    if kind == mapgen.NODE_ELITE:
        ok = combat_node(state, "elite")
        if ok:
            reward_screen(state, "elite")
            for message in services.elite_relic(state).messages:
                print(message)
            ui.pause()
        return ok
    if kind == mapgen.NODE_EVENT:
        event_site(state)
        return state.player.alive
    if kind == mapgen.NODE_REST:
        rest_site(state)
        return state.player.alive
    if kind == mapgen.NODE_SHOP:
        shop_site(state)
        return state.player.alive
    if kind == mapgen.NODE_TREASURE:
        treasure_site(state)
        return state.player.alive
    if kind == mapgen.NODE_BOSS:
        ok = combat_node(state, "boss")
        if ok:
            boss_victory(state)
        return ok
    return True


def boss_victory(state: RunState) -> None:
    resolution = services.boss_victory(state)
    ui.clear()
    ui.print_header("CHEFE DERROTADO!")
    reward_screen(state, "boss")
    for message in services.elite_relic(state).messages:
        print(message)
    ui.pause()
    if resolution.terminal == "endless_offer":
        for message in resolution.messages:
            print(message)
        idx = ui.choose("Escolha> ", ["Encerrar jornada (vitória)", "Continuar no Modo Infinito"])
        if idx == 0:
            win_game(state)
            return
        for message in services.enter_endless_mode(state).messages:
            print(message)
        ui.pause()
        return
    ui.clear()
    cabecalho = f"ATO {state.act} - {services.act_theme(state)}"
    if state.endless:
        cabecalho += " | MODO INFINITO"
    ui.print_header(cabecalho)
    for message in resolution.messages:
        print(message)
    print("Inimigos mais perigosos aguardam...")
    ui.pause()


def advance_act(state: RunState) -> None:
    resolution = services.advance_act(state)
    ui.clear()
    cabecalho = f"ATO {state.act} - {services.act_theme(state)}"
    if state.endless:
        cabecalho += " | MODO INFINITO"
    ui.print_header(cabecalho)
    for message in resolution.messages:
        print(message)
    print("Inimigos mais perigosos aguardam...")
    ui.pause()


def win_game(state: RunState) -> None:
    resolution = services.finish_run(state, "won")
    ui.clear()
    ui.print_header("VITÓRIA!")
    print("Você derrotou a Deusa da Morte e salvou estas terras!")
    summary = resolution.payload or {}
    for key in ("classe", "ato", "hp", "ouro", "cartas", "relinquias", "essencia"):
        if key in summary:
            print(f"{key.capitalize()}: {summary[key]}")
    ui.pause()


def map_loop(state: RunState) -> str:
    player = state.player
    while player.alive and not state.game_won:
        ui.clear()
        previous = None
        if state.current_col is not None and state.current_row > 0:
            previous = state.layers[state.current_row - 1][state.current_col]
        reachable = list(range(len(state.layers[state.current_row]))) if previous is None else previous.next_indices
        cabecalho = f"MAPA DO ATO {state.act} - {services.act_theme(state)}"
        if state.endless:
            cabecalho += " | MODO INFINITO"
        ui.print_header(cabecalho)
        mapgen.render_map(state.layers, state.current_row, state.current_col, reachable)
        print(f"HP {player.hp}/{player.max_hp} | Ouro {player.gold} | Ato {state.act} | Andar {state.current_row+1}/{len(state.layers)}")
        print()
        opts: List[str] = []
        mapping: List[Any] = []
        row = state.layers[state.current_row]
        for ci in reachable:
            if 0 <= ci < len(row):
                opts.append(mapgen.describe_node(row[ci]))
                mapping.append(ci)
        opts.extend(["Ver baralho/relíquias", "Arsenal e poções", "Usar poção", "Salvar e voltar ao menu"])
        mapping.extend(["deck", "weapons", "potion", "savequit"])

        idx = ui.choose("Escolha o caminho> ", opts)
        sel = mapping[idx]
        if sel == "deck":
            show_deck(player, state)
            continue
        if sel == "weapons":
            weapon_menu(state)
            continue
        if sel == "potion":
            potion_menu(state)
            continue
        if sel == "savequit":
            print("Jogo salvo." if do_save(state) else "Falha ao salvar.")
            ui.pause()
            return "quit"

        node = row[sel]
        state.current_col = sel
        ok = handle_node(state, node)
        if not player.alive:
            return "dead"
        if state.game_won:
            return "won"
        if node.kind == mapgen.NODE_BOSS:
            continue
        state.current_row += 1
        state.floor += 1
        if state.current_row >= len(state.layers):
            break
    if state.game_won:
        return "won"
    if not player.alive:
        return "dead"
    return "quit"


def serialize_state(state: RunState) -> Dict[str, Any]:
    return services.serialize_state(state)


def deserialize_state(data: Dict[str, Any]) -> RunState:
    return services.deserialize_state(data)


def do_save(state: RunState) -> bool:
    return save.save_game(serialize_state(state))


def do_load() -> Optional[RunState]:
    data = save.load_game()
    if not data:
        return None
    try:
        return deserialize_state(data)
    except Exception:
        return None


def sanctuary_menu() -> None:
    while True:
        meta = services.load_meta()
        ui.clear()
        ui.print_header("SANTUÁRIO ARCANO")
        print(f"Essência: {meta.essence} | Corridas: {meta.runs} | Vitórias: {meta.wins} | Abates: {meta.kills}")
        print(f"Armas encontradas: {meta.weapons_found} | Lendárias desbloqueadas: {'sim' if meta.unlocked_legendary else 'não'}")
        keys = ["vida", "ouro", "drop", "lendaria"]
        labels = ["+5 HP inicial", "+15 Ouro inicial", "+10% drop", "Desbloquear armas lendárias"]
        opts = [f"{label} - nível {meta.upgrades.get(key, 0)} ({meta.upgrade_cost(key)} essência)" for key, label in zip(keys, labels)]
        opts.append("Voltar")
        idx = ui.choose("Aprimoramento> ", opts)
        if idx == 4:
            return
        key = keys[idx]
        if meta.apply_upgrade(key):
            services.save_meta(meta)
            print("Aprimoramento adquirido!")
        else:
            print("Essência insuficiente.")
        ui.pause()


def _finish_run_flow(state: RunState, result: str) -> None:
    if result in ("dead", "won"):
        services.finish_run(state, result)
        ui.clear()
        ui.print_header("FIM DE JOGO" if result == "dead" else "VITÓRIA!")
        print("Sua jornada termina aqui... mas as cartas aguardam um novo herói." if result == "dead" else "Você venceu!")
        ui.pause()


def _mp_card_name(card_id: str) -> str:
    return multiplayer.MULTIPLAYER_CARDS.get(card_id, {}).get("name", str(card_id))


def _mp_banner(state: Any) -> None:
    for message in reversed(state.log):
        if str(message).startswith("PASSAR TURNO:"):
            print(f"=== {message} ===")
            return


def _mp_hud(game: Any) -> None:
    state = game.state
    modo = "PvP" if state.pvp else "Co-op"
    ui.print_header(f"MULTIJOGADOR LOCAL - {modo} - Turno {state.turn}")
    if state.players:
        ativo = state.players[state.active_index % len(state.players)]
        print(f"Vez de: {ativo.name}")
    _mp_banner(state)
    print(ui.line())
    print("Jogadores:")
    for index, player in enumerate(state.players):
        status = services.status_text(player.statuses)
        extra = f" | {status}" if status else ""
        mao = ", ".join(f"{i + 1}:{_mp_card_name(card)}" for i, card in enumerate(player.hand)) or "-"
        print(f"  {index + 1}) {player.name} ({player.class_id}) - HP {player.hp}/{player.max_hp} | Energia {player.energy} | Escudo {player.block}{extra}")
        print(f"     Mão: {mao}")
        print(f"     Poções: {', '.join(player.potions) or '-'} | Ouro: {player.gold} | Pronto: {'sim' if player.ready else 'não'}")
    print(ui.line())
    print("Oponentes:" if state.pvp else "Inimigos:")
    if state.pvp:
        for index, player in enumerate(state.players):
            status = services.status_text(player.statuses)
            extra = f" | {status}" if status else ""
            print(f"  {index + 1}) {player.name} - HP {player.hp}/{player.max_hp} | Escudo {player.block}{extra}")
    else:
        for index, enemy in enumerate(state.enemies, 1):
            status = services.status_text(enemy.get("statuses", {}))
            extra = f" | {status}" if status else ""
            print(f"  {index}) {enemy.get('name', 'Inimigo')} - HP {enemy.get('hp', 0)}/{enemy.get('max_hp', 0)} | Escudo {enemy.get('block', 0)}{extra}")
    print(ui.line())
    print("Log recente:")
    for message in state.log[-8:]:
        print(f"  - {message}")
    print(ui.line())


def multiplayer_menu() -> None:
    ui.clear()
    ui.print_header("MULTIJOGADOR LOCAL")
    quantidade = 2 + ui.choose("Número de jogadores> ", ["2 jogadores", "3 jogadores", "4 jogadores"])
    pvp = ui.choose("Modo> ", ["Cooperativo (Co-op)", "Competitivo (PvP)"]) == 1
    classes = list_classes()
    nomes: List[str] = []
    ids: List[str] = []
    for i in range(quantidade):
        padrao = f"Jogador {i + 1}"
        nome = ui.ask_text(f"Nome do {padrao} [{padrao}]: ", padrao) or padrao
        ci = ui.choose(f"Classe de {nome}> ", [f"{c.name} - {c.description}" for c in classes])
        nomes.append(nome)
        ids.append(classes[ci].id)
    game = multiplayer.MultiplayerGame(
        mode="local",
        player_names=nomes,
        player_classes=ids,
        max_players=quantidade,
        pvp=pvp,
    )
    while True:
        game.poll()
        ui.clear()
        _mp_hud(game)
        state = game.state
        if state.status == "draft":
            opts = ["Escolher recompensa", "Iniciar draft", "Sair do multijogador"]
        elif state.status == "playing":
            opts = ["Jogar carta", "Usar poção", "Passar turno", "Iniciar draft", "Sair do multijogador"]
        else:
            opts = ["Iniciar sala", "Sair do multijogador"]
        idx = ui.choose("Ação> ", opts)
        if idx == len(opts) - 1:
            game.disconnect()
            print("Saindo do modo multijogador.")
            ui.pause()
            return
        if state.status == "draft":
            if idx == 0:
                opcoes = list(state.draft_options)
                if not opcoes:
                    for message in game.start_draft().messages:
                        print(message)
                    opcoes = list(state.draft_options)
                if opcoes:
                    for jogador_idx, jogador in enumerate(state.players):
                        if jogador.hp <= 0 or jogador.name in state.drafted:
                            continue
                        escolha = ui.choose(
                            f"Recompensa para {jogador.name}> ",
                            [multiplayer.MULTIPLAYER_CARDS[c]["name"] for c in opcoes],
                        )
                        resultado = game.action({
                            "type": "draft",
                            "player_index": jogador_idx,
                            "card_id": opcoes[escolha],
                        })
                        for message in resultado.messages:
                            print(message)
                        if state.status != "draft":
                            break
            else:
                for message in game.start_draft().messages:
                    print(message)
        elif state.status != "playing":
            for message in game.start_lobby().messages:
                print(message)
        else:
            jogador_idx = state.active_index % len(state.players) if state.players else 0
            jogador = state.players[jogador_idx] if state.players else None
            if idx == 0 and jogador is not None:
                if not jogador.hand:
                    print("Sua mão está vazia.")
                else:
                    mao = ui.choose(
                        "Carta> ",
                        [f"{i + 1}) {_mp_card_name(card)}" for i, card in enumerate(jogador.hand)],
                        allow_back=True,
                    )
                    if mao != -1:
                        alvos: List[str] = []
                        indices: List[int] = []
                        if state.pvp:
                            for i, outro in enumerate(state.players):
                                if i != jogador_idx and outro.hp > 0:
                                    alvos.append(outro.name)
                                    indices.append(i)
                        else:
                            for i, inimigo in enumerate(state.enemies):
                                if int(inimigo.get("hp", 0)) > 0:
                                    alvos.append(f"{inimigo.get('name', 'Inimigo')} (HP {inimigo.get('hp', 0)})")
                                    indices.append(i)
                        alvo: Optional[int] = None
                        if alvos:
                            escolha = ui.choose("Alvo> ", alvos, allow_back=True)
                            if escolha != -1:
                                alvo = indices[escolha]
                        resultado = game.action({
                            "type": "play_card",
                            "player_index": jogador_idx,
                            "hand_index": mao,
                            "target_index": alvo,
                        })
                        for message in resultado.messages:
                            print(message)
            elif idx == 1 and jogador is not None:
                if not jogador.potions:
                    print("Você não tem poções.")
                else:
                    slot = ui.choose("Poção> ", list(jogador.potions), allow_back=True)
                    if slot != -1:
                        resultado = game.action({
                            "type": "use_potion",
                            "player_index": jogador_idx,
                            "slot": slot,
                        })
                        for message in resultado.messages:
                            print(message)
            elif idx == 2 and jogador is not None:
                resultado = game.action({"type": "end_turn", "player_index": jogador_idx})
                for message in resultado.messages:
                    print(message)
                _mp_banner(state)
            else:
                for message in game.start_draft().messages:
                    print(message)
        ui.pause()


def main_menu(seed: Optional[int] = None, act: int = 1) -> None:
    while True:
        ui.clear()
        ui.print_header("CRÔNICAS DAS CARTAS ARCANAS")
        print("Um RPG roguelite de cartas - enfrente a Deusa da Morte no Ato 5!\n")
        has_save = save.load_game() is not None
        opts = [
            "Novo jogo (Nova Jornada)",
            "Continuar" + (" (indisponível)" if not has_save else ""),
            "Santuário Arcano",
            "Multijogador local",
            "Modo Infinito (Ato 6)",
            "Ajuda (Como Jogar)",
            "Sair",
        ]
        idx = ui.choose("> ", opts)
        if idx == 0:
            state = start_new_run(seed=seed, act=act)
            if state:
                _finish_run_flow(state, map_loop(state))
        elif idx == 1:
            if not has_save:
                print("Nenhum jogo salvo encontrado.")
                ui.pause()
                continue
            state = do_load()
            if not state:
                print("Falha ao carregar o save.")
                ui.pause()
                continue
            _finish_run_flow(state, map_loop(state))
        elif idx == 2:
            sanctuary_menu()
        elif idx == 3:
            multiplayer_menu()
        elif idx == 4:
            state = start_endless_run(seed=seed)
            if state:
                _finish_run_flow(state, map_loop(state))
        elif idx == 5:
            show_help()
        else:
            print("Até a próxima aventura!")
            break


def show_help() -> None:
    ui.clear()
    ui.print_header("COMO JOGAR")
    for line in services.help_lines():
        print(f"- {line}")
    ui.pause()


help_screen = show_help
