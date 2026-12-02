from __future__ import annotations

import tkinter as tk
from typing import Callable, List, Optional

from entities.classes import list_classes
from game.multiplayer import ClientConnector, HostServer, MULTIPLAYER_CARDS, MultiplayerGame, MpResult
from ui import animations


class MultiplayerMenu(tk.Toplevel):
    def __init__(self, master, on_start: Callable[[MultiplayerGame], None]):
        super().__init__(master)
        self.title("Crônicas das Cartas Arcanas - Multijogador")
        self.geometry("540x640")
        self.resizable(False, False)
        self.configure(bg="#111827")
        self.on_start = on_start
        self.game: Optional[MultiplayerGame] = None
        self._server: Optional[HostServer] = None
        self._tick_id: Optional[str] = None
        self._transferido = False
        self._local_index = 0
        self.classes = list_classes()
        self.class_names = [definition.name for definition in self.classes]
        self.class_names_by_id = {definition.id: definition.name for definition in self.classes}
        self.class_ids = {definition.name: definition.id for definition in self.classes}
        self.protocol("WM_DELETE_WINDOW", self._fechar)
        self._construir()

    def _construir(self) -> None:
        titulo = tk.Label(self, text="Crônicas das Cartas Arcanas - Multijogador", font=("Segoe UI", 14, "bold"), bg="#111827", fg="#e5e7eb")
        titulo.pack(pady=(12, 8))

        formulario = tk.LabelFrame(self, text="Dados da partida", bg="#111827", fg="#e5e7eb")
        formulario.pack(padx=16, pady=4, fill="x")

        def linha(row: int, texto: str) -> None:
            tk.Label(formulario, text=texto, bg="#111827", fg="#d1d5db").grid(row=row, column=0, sticky="w", pady=3, padx=(8, 4))

        linha(0, "Seu nome:")
        self.nome_var = tk.StringVar(value="Jogador 1")
        tk.Entry(formulario, textvariable=self.nome_var, width=24).grid(row=0, column=1, sticky="w", pady=3)

        linha(1, "IP do host:")
        self.ip_var = tk.StringVar(value="127.0.0.1")
        tk.Entry(formulario, textvariable=self.ip_var, width=24).grid(row=1, column=1, sticky="w", pady=3)

        linha(2, "Porta:")
        self.porta_var = tk.StringVar(value="7777")
        tk.Entry(formulario, textvariable=self.porta_var, width=24).grid(row=2, column=1, sticky="w", pady=3)

        linha(3, "Jogadores:")
        self.num_var = tk.StringVar(value="2")
        tk.Spinbox(formulario, from_=2, to=4, width=8, textvariable=self.num_var, state="readonly").grid(row=3, column=1, sticky="w", pady=3)

        self.classe_vars: List[tk.StringVar] = []
        for indice in range(4):
            linha(4 + indice, f"Classe {indice + 1}:")
            variable = tk.StringVar(value=self.class_names[indice % len(self.class_names)])
            tk.OptionMenu(formulario, variable, *self.class_names).grid(row=4 + indice, column=1, sticky="w", pady=2)
            self.classe_vars.append(variable)

        botoes = tk.Frame(self, bg="#111827")
        botoes.pack(padx=16, pady=8, fill="x")
        tk.Button(botoes, text="Co-op Local", width=18, command=lambda: self._local(False), bg="#2563eb", fg="white", relief="flat").pack(side="left", padx=3, pady=3)
        tk.Button(botoes, text="PvP Local", width=18, command=lambda: self._local(True), bg="#7c3aed", fg="white", relief="flat").pack(side="left", padx=3, pady=3)
        tk.Button(botoes, text="Host LAN", width=18, command=self._host, bg="#15803d", fg="white", relief="flat").pack(side="left", padx=3, pady=3)
        tk.Button(botoes, text="Cliente LAN", width=18, command=self._cliente, bg="#b45309", fg="white", relief="flat").pack(side="left", padx=3, pady=3)

        self.lobby_frame = tk.LabelFrame(self, text="Sala", bg="#111827", fg="#e5e7eb")
        self.lobby_frame.pack(padx=16, pady=4, fill="both", expand=True)
        tk.Label(self.lobby_frame, text="Escolha um modo para começar.", bg="#111827", fg="#9ca3af").pack(pady=10)

        controle = tk.Frame(self, bg="#111827")
        controle.pack(padx=16, pady=6, fill="x")
        self.pronto_btn = tk.Button(controle, text="Pronto", width=14, state="disabled", command=self._pronto, bg="#15803d", fg="white", relief="flat")
        self.pronto_btn.pack(side="left", padx=4)
        self.iniciar_btn = tk.Button(controle, text="Iniciar", width=14, state="disabled", command=self._iniciar_sala, bg="#2563eb", fg="white", relief="flat")
        self.iniciar_btn.pack(side="left", padx=4)
        tk.Button(controle, text="Voltar", width=14, command=self._fechar, bg="#374151", fg="white", relief="flat").pack(side="left", padx=4)

        self.estado_var = tk.StringVar(value="Escolha uma opção para começar.")
        tk.Label(self, textvariable=self.estado_var, fg="#fbbf24", bg="#111827", wraplength=480, justify="left").pack(padx=16, pady=6, fill="x")

    def _porta(self) -> Optional[int]:
        try:
            porta = int(self.porta_var.get().strip() or "7777")
        except ValueError:
            self.estado_var.set("Porta inválida. Use um número de 1 a 65535.")
            return None
        if not 1 <= porta <= 65535:
            self.estado_var.set("Porta inválida. Use um número de 1 a 65535.")
            return None
        return porta

    def _quantidade(self) -> int:
        try:
            return max(2, min(4, int(self.num_var.get())))
        except ValueError:
            return 2

    def _nome(self) -> str:
        return self.nome_var.get().strip() or "Jogador 1"

    def _classes(self) -> List[str]:
        return [self.class_ids.get(var.get(), "guerreiro") for var in self.classe_vars[:self._quantidade()]]

    def _nomes(self) -> List[str]:
        nome_local = self._nome()
        nomes = [nome_local]
        for indice in range(1, self._quantidade()):
            nome = f"Jogador {indice + 1}"
            while nome in nomes:
                nome += " B"
            nomes.append(nome)
        return nomes

    def _mostrar_resultado(self, resultado: MpResult) -> None:
        texto = " | ".join(str(mensagem) for mensagem in resultado.messages)
        if not texto:
            texto = "Ação concluída." if resultado.ok else "Ação recusada."
        self.estado_var.set(texto)

    def _iniciar(self, game: MultiplayerGame) -> None:
        if self._tick_id:
            try:
                self.after_cancel(self._tick_id)
            except Exception:
                pass
            self._tick_id = None
        self._transferido = True
        setattr(game, "local_index", self._local_index)
        self.on_start(game)
        self.destroy()

    def _fechar(self) -> None:
        self._transferido = True
        if self._tick_id:
            try:
                self.after_cancel(self._tick_id)
            except Exception:
                pass
        if self.game is not None:
            self.game.disconnect()
        self.destroy()

    def _local(self, pvp: bool) -> None:
        game = MultiplayerGame(
            mode="local",
            player_names=self._nomes(),
            player_classes=self._classes(),
            max_players=self._quantidade(),
            pvp=pvp,
        )
        self.game = game
        self._local_index = 0
        self._iniciar(game)

    def _entrar_lobby(self, mensagem: str) -> None:
        self.pronto_btn.configure(state="normal")
        self.iniciar_btn.configure(state="normal")
        self.estado_var.set(mensagem)
        self._render_lobby()
        self._tick_id = self.after(200, self._tick_lan)

    def _host(self) -> None:
        porta = self._porta()
        if porta is None:
            return
        game = MultiplayerGame(
            mode="lan",
            player_names=self._nomes(),
            player_classes=self._classes(),
            max_players=self._quantidade(),
            pvp=False,
            is_host=True,
            port=porta,
        )
        if game.server is None:
            self.estado_var.set("Não foi possível iniciar o servidor nesta porta.")
            return
        self.game = game
        self._server = game.server
        self._local_index = 0
        resultado = game.action({"type": "join", "name": self._nome(), "class_id": self._classes()[0]})
        game.action({"type": "ready", "index": 0, "ready": True})
        if hasattr(game, "_broadcast_state"):
            game._broadcast_state()
        self._entrar_lobby(f"Host LAN ativo na porta {porta}. Aguardando jogadores.")
        self._mostrar_resultado(resultado)

    def _cliente(self) -> None:
        porta = self._porta()
        if porta is None:
            return
        host = self.ip_var.get().strip() or "127.0.0.1"
        peer = ClientConnector.connect(host, porta)
        if peer is None:
            self.estado_var.set(f"Não foi possível conectar a {host}:{porta}.")
            return
        game = MultiplayerGame(
            mode="lan",
            peer=peer,
            is_host=False,
            max_players=self._quantidade(),
            player_names=self._nomes(),
            player_classes=self._classes(),
        )
        self.game = game
        resultado = game.action({"type": "join", "name": self._nome(), "class_id": self._classes()[0]})
        self._local_index = self._localizar()
        self._entrar_lobby(f"Conectado a {host}:{porta}. Aguardando o host iniciar a sala.")
        self._mostrar_resultado(resultado)

    def _localizar(self) -> int:
        if self.game is None:
            return 0
        nome = self._nome()
        for indice, slot in enumerate(self.game.lobby.slots):
            if slot.nome == nome:
                return indice
        return 0

    def _render_lobby(self) -> None:
        for child in list(self.lobby_frame.winfo_children()):
            child.destroy()
        if self.game is None:
            return
        lobby = self.game.lobby
        tk.Label(self.lobby_frame, text=f"Conectados: {lobby.available()}/{len(lobby.slots)} | Prontos: {lobby.ready_count()}", bg="#111827", fg="#e5e7eb").pack(anchor="w", pady=2)
        for indice, slot in enumerate(lobby.slots):
            classe = self.class_names_by_id.get(slot.class_id, slot.class_id)
            texto = f"{indice + 1}. {slot.nome or 'Vago'} - {classe} | {'Conectado' if slot.conectado else 'Desconectado'} | {'Pronto' if slot.pronto else 'Aguardando'}"
            if indice == self._local_index:
                texto += " (Você)"
            tk.Label(self.lobby_frame, text=texto, bg="#111827", fg="#d1d5db", anchor="w").pack(fill="x", padx=6, pady=2)

    def _tick_lan(self) -> None:
        if not self.winfo_exists() or self._transferido or self.game is None:
            return
        self.game.poll()
        self._local_index = self._localizar()
        self._render_lobby()
        if self.game.state.status == "playing" or self.game.lobby.started:
            self._iniciar(self.game)
            return
        self._tick_id = self.after(200, self._tick_lan)

    def _pronto(self) -> None:
        if self.game is None:
            return
        resultado = self.game.action({"type": "ready", "index": self._local_index, "ready": True})
        self._mostrar_resultado(resultado)
        self._render_lobby()

    def _iniciar_sala(self) -> None:
        if self.game is None:
            return
        lobby = self.game.lobby
        conectados = lobby.available()
        if conectados < 2:
            self.estado_var.set("São necessários pelo menos 2 jogadores conectados.")
            return
        if lobby.ready_count() < conectados:
            self.estado_var.set("Aguarde todos os jogadores ficarem prontos.")
            return
        resultado = self.game.action({"type": "start"})
        self._mostrar_resultado(resultado)


class MultiplayerHUD(tk.Frame):
    def __init__(self, parent, game: MultiplayerGame, on_exit):
        super().__init__(parent, bg="#0b1020")
        self.game = game
        self.on_exit = on_exit
        self.anim = animations.AnimationController()
        self.local_index = int(getattr(game, "local_index", 0) or 0)
        self.ultimo_turno = game.state.turn
        self._tick_id: Optional[str] = None
        self.configure(padx=12, pady=12)
        classes = list_classes()
        self.class_names_by_id = {definition.id: definition.name for definition in classes}
        self.fases = {"lobby": "Sala", "playing": "Combate", "draft": "Recompensa", "finished": "Encerrado"}

        self.modo_var = tk.StringVar(value="")
        tk.Label(self, textvariable=self.modo_var, font=("Segoe UI", 14, "bold"), bg="#0b1020", fg="#e5e7eb").pack(anchor="w")

        self.resultado_var = tk.StringVar(value="")
        tk.Label(self, textvariable=self.resultado_var, bg="#0b1020", fg="#fbbf24", wraplength=560, justify="left").pack(anchor="w")

        self.banner_var = tk.StringVar(value="PASSAR TURNO")
        tk.Label(self, textvariable=self.banner_var, bg="#111827", fg="#fbbf24", font=("Segoe UI", 10, "bold")).pack(fill="x", pady=2)
        self.banner_canvas = tk.Canvas(self, height=42, bg="#111827", highlightthickness=0)
        self.banner_canvas.pack(fill="x", pady=2)

        self.jogadores_frame = tk.LabelFrame(self, text="Jogadores", bg="#111827", fg="#e5e7eb")
        self.jogadores_frame.pack(fill="x", pady=6)
        self.jogadores_labels: List[tk.Label] = []
        for _ in range(4):
            label = tk.Label(self.jogadores_frame, text="", bg="#111827", anchor="w", justify="left")
            label.pack(fill="x", padx=6, pady=1)
            self.jogadores_labels.append(label)

        self.inimigos_frame = tk.LabelFrame(self, text="Inimigos", bg="#111827", fg="#e5e7eb")
        self.inimigos_frame.pack(fill="x", pady=6)
        self.inimigos_labels: List[tk.Label] = []
        for _ in range(4):
            label = tk.Label(self.inimigos_frame, text="", bg="#111827", anchor="w", justify="left")
            label.pack(fill="x", padx=6, pady=1)
            self.inimigos_labels.append(label)

        self.mao_frame = tk.LabelFrame(self, text="Mão do jogador ativo", bg="#111827", fg="#e5e7eb")
        self.mao_frame.pack(fill="x", pady=6)
        self.indice_selecionado = tk.IntVar(value=0)

        self.draft_frame = tk.LabelFrame(self, text="Recompensa", bg="#111827", fg="#e5e7eb")
        self.draft_frame.pack(fill="x", pady=6)
        self.recompensa_var = tk.StringVar(value="")

        self.acoes_frame = tk.LabelFrame(self, text="Ações", bg="#111827", fg="#e5e7eb")
        self.acoes_frame.pack(fill="x", pady=6)
        self._botao(self.acoes_frame, "Jogar Carta", self._jogar_selecionada, "#2563eb").pack(side="left", padx=4, pady=4)
        self._botao(self.acoes_frame, "Usar Poção", self._usar_pocao, "#15803d").pack(side="left", padx=4, pady=4)
        self._botao(self.acoes_frame, "Passar Turno", self._passar_turno, "#374151").pack(side="left", padx=4, pady=4)
        self._botao(self.acoes_frame, "Escolher Recompensa", self._escolher_recompensa, "#7c3aed").pack(side="left", padx=4, pady=4)
        self._botao(self.acoes_frame, "Sair", self._sair, "#b91c1c").pack(side="left", padx=4, pady=4)

        tk.Label(self, text="Registro da partida", bg="#0b1020", fg="#e5e7eb").pack(anchor="w")
        self.log_text = tk.Text(self, height=7, width=60, state="disabled", bg="#0f172a", fg="#d1d5db", relief="flat")
        self.log_text.pack(fill="both", expand=True, pady=4)

        self.refresh()
        self._tick_id = self.after(200, self._tick)

    def _botao(self, parent, texto: str, comando, cor: str) -> tk.Button:
        return tk.Button(parent, text=texto, command=comando, bg=cor, fg="white", activebackground="#4b5563", relief="flat", font=("Segoe UI", 9, "bold"), padx=8, pady=4)

    def _mostrar_resultado(self, resultado: MpResult) -> None:
        texto = " | ".join(str(mensagem) for mensagem in resultado.messages)
        if not texto:
            texto = "Ação concluída." if resultado.ok else "Ação recusada."
        self.resultado_var.set(texto)

    def _executar(self, payload) -> MpResult:
        resultado = self.game.action(payload)
        self._mostrar_resultado(resultado)
        self.refresh()
        return resultado

    def _jogar_selecionada(self) -> None:
        self._jogar(int(self.indice_selecionado.get()))

    def _jogar(self, hand_index: int) -> None:
        ativo = self.game.state.active_index
        payload = {"type": "play_card", "player_index": ativo, "hand_index": hand_index}
        alvo = self._alvo(ativo)
        if alvo is not None:
            payload["target_index"] = alvo
        self._executar(payload)

    def _alvo(self, ativo: int) -> Optional[int]:
        state = self.game.state
        if state.pvp:
            for indice, player in enumerate(state.players):
                if indice != ativo and player.hp > 0:
                    return indice
            return None
        for indice, enemy in enumerate(state.enemies):
            if int(enemy.get("hp", 0)) > 0:
                return indice
        return None

    def _usar_pocao(self) -> None:
        ativo = self.game.state.active_index
        self._executar({"type": "use_potion", "player_index": ativo, "slot": 0})

    def _passar_turno(self) -> None:
        ativo = self.game.state.active_index
        self._executar({"type": "end_turn", "player_index": ativo})

    def _escolher_recompensa(self) -> None:
        opcoes = list(self.game.state.draft_options)
        card_id = self.recompensa_var.get() or (opcoes[0] if opcoes else "")
        self._executar({"type": "draft", "player_index": self.game.state.active_index, "card_id": card_id})

    def _banner(self, texto: str) -> None:
        self.banner_var.set(texto)
        animations.turn_banner(self.banner_canvas, texto, controller=self.anim)

    def _sair(self) -> None:
        self.anim.cancel_all()
        if self._tick_id:
            try:
                self.after_cancel(self._tick_id)
            except Exception:
                pass
        self.game.disconnect()
        self.on_exit()

    def _tick(self) -> None:
        if not self.winfo_exists():
            return
        self.game.poll()
        self.refresh()
        self._tick_id = self.after(200, self._tick)

    def _cartao(self, card_id: str) -> dict:
        return MULTIPLAYER_CARDS.get(card_id, {"id": card_id, "name": card_id, "damage": 0, "hits": 0, "block": 0, "heal": 0})

    def refresh(self) -> None:
        state = self.game.state
        tipo = "PvP" if state.pvp else "Co-op"
        fase = self.fases.get(state.status, state.status)
        modos = {"local": "Local", "lan": "LAN", "hotseat": "Local"}
        modo = modos.get(self.game.mode, self.game.mode)
        self.modo_var.set(f"Modo: {modo} ({tipo}) | Fase: {fase} | Turno {state.turn}")
        if state.turn != self.ultimo_turno:
            self.ultimo_turno = state.turn
            ativo = state.players[state.active_index].name if state.players else "ninguém"
            self._banner(f"PASSAR TURNO: {ativo}")

        for indice, label in enumerate(self.jogadores_labels):
            if indice >= len(state.players):
                label.configure(text=f"{indice + 1}. Vago", fg="#6b7280")
                continue
            player = state.players[indice]
            vez = " (vez)" if indice == state.active_index and state.status != "finished" else ""
            local = " (você)" if self.game.mode != "local" and indice == self.local_index else ""
            classe = self.class_names_by_id.get(player.class_id, player.class_id)
            texto = f"{indice + 1}. {player.name}{vez}{local} - {classe} | HP {player.hp}/{player.max_hp} | Energia {player.energy} | Escudo {player.block} | Poções {len(player.potions)}"
            label.configure(text=texto, fg="#166534" if indice == state.active_index else "#111827")

        for indice, label in enumerate(self.inimigos_labels):
            if indice >= len(state.enemies):
                label.configure(text="")
                continue
            enemy = state.enemies[indice]
            label.configure(text=f"{enemy.get('name', 'Inimigo')} - HP {enemy.get('hp', 0)}/{enemy.get('max_hp', 0)} | Escudo {enemy.get('block', 0)}")

        for child in list(self.mao_frame.winfo_children()):
            child.destroy()
        ativo = state.players[state.active_index] if 0 <= state.active_index < len(state.players) else None
        if ativo is None or not ativo.hand:
            tk.Label(self.mao_frame, text="Nenhuma carta na mão.", bg="#111827", fg="#9ca3af").pack(anchor="w", padx=6, pady=3)
        else:
            for indice, card_id in enumerate(ativo.hand):
                card = self._cartao(card_id)
                detalhes = []
                if card.get("damage"):
                    chunks = f"{card['damage']} de dano" if int(card.get("hits", 1) or 1) <= 1 else f"{card['damage']}x{card.get('hits')} de dano"
                    detalhes.append(chunks)
                if card.get("block"):
                    detalhes.append(f"{card['block']} de escudo")
                if card.get("heal"):
                    detalhes.append(f"{card['heal']} de cura")
                texto = f"{indice + 1}. {card['name']}" + (f" - {', '.join(detalhes)}" if detalhes else "")
                tk.Radiobutton(self.mao_frame, text=texto, variable=self.indice_selecionado, value=indice, bg="#111827", fg="#d1d5db", selectcolor="#374151", anchor="w").pack(fill="x", padx=6)
            if self.indice_selecionado.get() >= len(ativo.hand):
                self.indice_selecionado.set(0)

        for child in list(self.draft_frame.winfo_children()):
            child.destroy()
        opcoes = list(state.draft_options)
        if not opcoes:
            tk.Label(self.draft_frame, text="Sem recompensa pendente.", bg="#111827", fg="#9ca3af").pack(anchor="w", padx=6, pady=3)
        else:
            for card_id in opcoes:
                card = self._cartao(card_id)
                tk.Radiobutton(self.draft_frame, text=card["name"], variable=self.recompensa_var, value=card_id, bg="#111827", fg="#d1d5db", selectcolor="#374151", anchor="w").pack(fill="x", padx=6)
            if self.recompensa_var.get() not in opcoes:
                self.recompensa_var.set(opcoes[0])

        self.log_text.configure(state="normal")
        self.log_text.delete("1.0", "end")
        self.log_text.insert("1.0", "\n".join(f"- {linha}" for linha in state.log[-12:]))
        self.log_text.configure(state="disabled")
