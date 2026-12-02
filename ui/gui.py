from __future__ import annotations

import random
import tkinter as tk
from tkinter import font as tkfont
from typing import Any, Callable, Dict, List, Optional

from cards.base import Card
from entities.classes import list_classes
from entities.combatant import Enemy
from game import mapgen, save, services
from game.meta import load_meta, save_meta
from game.multiplayer import MULTIPLAYER_CARDS, MultiplayerGame
from ui import animations
from ui.mp_gui import MultiplayerHUD, MultiplayerMenu

RARITY_COLORS = {"comum": "#6b7280", "incomum": "#2563eb", "rara": "#d97706", "lendaria": "#b45309"}
TYPE_COLORS = {"ataque": "#7f1d1d", "defesa": "#1e3a8a", "habilidade": "#14532d", "poder": "#581c87"}
NODE_COLORS = {
    mapgen.NODE_COMBAT: "#4b5563",
    mapgen.NODE_ELITE: "#b91c1c",
    mapgen.NODE_EVENT: "#7c3aed",
    mapgen.NODE_REST: "#15803d",
    mapgen.NODE_SHOP: "#b45309",
    mapgen.NODE_TREASURE: "#ca8a04",
    mapgen.NODE_BOSS: "#7f1d1d",
}


class ScrollFrame(tk.Frame):
    def __init__(self, parent, bg="#111827"):
        super().__init__(parent, bg=bg)
        self.canvas = tk.Canvas(self, borderwidth=0, highlightthickness=0, bg=bg)
        self.vsb = tk.Scrollbar(self, orient="vertical", command=self.canvas.yview)
        self.inner = tk.Frame(self.canvas, bg=bg)
        self.inner.bind("<Configure>", lambda e: self.canvas.configure(scrollregion=self.canvas.bbox("all")))
        self.win = self.canvas.create_window((0, 0), window=self.inner, anchor="nw")
        self.canvas.configure(yscrollcommand=self.vsb.set)
        self.canvas.pack(side="left", fill="both", expand=True)
        self.vsb.pack(side="right", fill="y")
        self.canvas.bind("<Configure>", lambda e: self.canvas.itemconfig(self.win, width=e.width))
        self.inner.bind("<Enter>", lambda e: self.canvas.bind_all("<MouseWheel>", self._scroll))
        self.inner.bind("<Leave>", lambda e: self.canvas.unbind_all("<MouseWheel>"))

    def _scroll(self, event):
        try:
            self.canvas.yview_scroll(int(-1 * (event.delta / 120)), "units")
        except Exception:
            pass


class GameGUI(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Crônicas das Cartas Arcanas")
        self.geometry("1280x800")
        self.minsize(1100, 720)
        self.configure(bg="#0b1020")
        self.state: Optional[services.RunState] = None
        self.current: Optional[tk.Frame] = None
        self.root_frame = tk.Frame(self, bg="#0b1020")
        self.root_frame.pack(fill="both", expand=True)
        self.after_id: Optional[str] = None
        self.anim = animations.AnimationController()
        self.fx_canvas: Optional[tk.Canvas] = None
        self.enemy_canvas: Dict[int, tk.Canvas] = {}
        self.enemy_art: Dict[int, List[int]] = {}
        self.enemy_bar: Dict[int, tuple] = {}
        self.combat_setup: Optional[services.CombatSetup] = None
        self.combat_node_kind = "normal"
        self.combat_phase = "player"
        self.pending_card_idx: Optional[int] = None
        self.in_combat = False
        self.shop_offer: Optional[services.ShopOffer] = None
        self.mp_game: Optional[MultiplayerGame] = None
        self.mp_hud: Optional[MultiplayerHUD] = None
        self.mp_draft_frame: Optional[tk.Frame] = None
        self.f_title = tkfont.Font(family="Segoe UI", size=22, weight="bold")
        self.f_h1 = tkfont.Font(family="Segoe UI", size=16, weight="bold")
        self.f_h2 = tkfont.Font(family="Segoe UI", size=12, weight="bold")
        self.f_body = tkfont.Font(family="Segoe UI", size=10)
        self.f_small = tkfont.Font(family="Segoe UI", size=9)
        self.bind("<Key>", self.on_key)
        self.show_menu()

    def clear(self):
        if self.after_id:
            try:
                self.after_cancel(self.after_id)
            except Exception:
                pass
            self.after_id = None
        self.anim.cancel_all()
        if self.current:
            self.current.destroy()
        self.current = tk.Frame(self.root_frame, bg="#0b1020")
        self.current.pack(fill="both", expand=True)
        self.in_combat = False
        self.fx_canvas = None
        self.enemy_canvas.clear()
        self.enemy_art.clear()
        self.enemy_bar.clear()

    def btn(self, parent, text, cmd, bg="#374151", width=None, state="normal", font=None):
        b = tk.Button(parent, text=text, command=cmd, bg=bg, fg="white", activebackground="#4b5563", activeforeground="white", relief="flat", padx=10, pady=6, font=font or self.f_body, state=state, disabledforeground="#9ca3af")
        if width:
            b.configure(width=width)
        return b

    def page_title(self, parent, text, sub=""):
        tk.Label(parent, text=text, font=self.f_title, fg="#e5e7eb", bg="#0b1020").pack(pady=(14, 2))
        if sub:
            tk.Label(parent, text=sub, font=self.f_body, fg="#9ca3af", bg="#0b1020").pack(pady=(0, 8))

    def message(self, title, text, back):
        self.clear()
        f = self.current
        self.page_title(f, title)
        tk.Label(f, text=text, font=self.f_body, fg="#e5e7eb", bg="#0b1020", wraplength=900, justify="center").pack(pady=20)
        self.btn(f, "Continuar", back, bg="#2563eb").pack(pady=10)

    def show_menu(self):
        self.clear()
        if self.mp_game is not None:
            self.mp_game.disconnect()
        self.state = None
        self.mp_game = None
        self.mp_hud = None
        f = self.current
        self.page_title(f, "Crônicas das Cartas Arcanas", "RPG roguelite de cartas com interface gráfica")
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=24)
        self.btn(box, "Nova Jornada", self.show_class_select, bg="#2563eb", width=30).pack(pady=5)
        self.btn(box, "Modo Infinito", lambda: self.show_class_select(True), bg="#b45309", width=30).pack(pady=5)
        self.btn(box, "Continuar", self.continue_game, bg="#374151", width=30, state=("normal" if save.load_game() is not None else "disabled")).pack(pady=5)
        self.btn(box, "Multijogador", self.open_multiplayer, bg="#7c3aed", width=30).pack(pady=5)
        self.btn(box, "Santuário Arcano", self.show_sanctuary, bg="#b45309", width=30).pack(pady=5)
        self.btn(box, "Como Jogar", self.show_help, bg="#374151", width=30).pack(pady=5)
        self.btn(box, "Sair", self.destroy, bg="#374151", width=30).pack(pady=5)
        tk.Label(f, text="Atalhos: 1-9 jogam cartas | Espaço encerra o turno", font=self.f_small, fg="#6b7280", bg="#0b1020").pack(side="bottom", pady=12)

    def show_help(self):
        txt = "\n".join("- " + line for line in services.help_lines())
        self.message("Como Jogar", txt, self.show_menu)

    def show_class_select(self, endless: bool = False):
        self.clear()
        f = self.current
        titulo = "Modo Infinito" if endless else "Nova Jornada"
        subtitulo = "Escolha sua classe para o Desafio Infinito" if endless else "Escolha sua classe"
        self.page_title(f, titulo, subtitulo)
        wrap = ScrollFrame(f, bg="#0b1020")
        wrap.pack(fill="both", expand=True, padx=20, pady=8)
        for definition in list_classes():
            card = tk.Frame(wrap.inner, bg="#111827", padx=12, pady=10, highlightthickness=1, highlightbackground="#374151")
            card.pack(fill="x", pady=6)
            top = tk.Frame(card, bg="#111827")
            top.pack(fill="x")
            tk.Label(top, text=definition.name, font=self.f_h1, fg="#e5e7eb", bg="#111827").pack(side="left")
            tk.Label(top, text=f"HP {definition.max_hp}  Energia {definition.max_energy}  Ouro {definition.gold}", font=self.f_body, fg="#9ca3af", bg="#111827").pack(side="right")
            tk.Label(card, text=definition.description, font=self.f_body, fg="#d1d5db", bg="#111827", wraplength=950, justify="left").pack(anchor="w")
            relic = services.content.RELICS.get(definition.start_relic, {})
            weapon = services.get_weapon(services.START_WEAPONS.get(definition.id))
            tk.Label(card, text=f"Relíquia: {relic.get('name', '')} - {relic.get('desc', '')}", font=self.f_small, fg="#fbbf24", bg="#111827", wraplength=950, justify="left").pack(anchor="w")
            tk.Label(card, text=f"Arma inicial: {weapon.short() if weapon else '-'} - {weapon.description if weapon else ''}", font=self.f_small, fg="#93c5fd", bg="#111827", wraplength=950, justify="left").pack(anchor="w", pady=(2, 4))
            rotulo = f"Jogar no Modo Infinito com {definition.name}" if endless else f"Jogar com {definition.name}"
            self.btn(card, rotulo, lambda cid=definition.id: self.start_run(cid, endless), bg="#b45309" if endless else "#2563eb").pack(anchor="e")
        self.btn(f, "Voltar", self.show_menu, bg="#374151").pack(pady=8)

    def start_run(self, class_id: str, endless: bool = False):
        meta = load_meta()
        if endless:
            self.state = services.create_endless_run(seed=None, meta=meta, class_id=class_id)
        else:
            self.state = services.create_run(class_id, meta=meta)
        self.show_map()

    def continue_game(self):
        data = save.load_game()
        if not data:
            self.show_menu()
            return
        try:
            self.state = services.deserialize_state(data)
            self.show_map()
        except Exception:
            self.show_menu()

    def reachable(self) -> List[int]:
        st = self.state
        if not st:
            return []
        row = st.layers[st.current_row]
        if st.current_row == 0 and st.current_col is None:
            return list(range(len(row)))
        if st.current_col is not None and st.current_row > 0:
            previous = st.layers[st.current_row - 1][st.current_col]
            return [i for i in previous.next_indices if 0 <= i < len(row)]
        return list(range(len(row)))

    def show_map(self):
        st = self.state
        if not st:
            self.show_menu()
            return
        self.clear()
        f = self.current
        top = tk.Frame(f, bg="#111827", padx=10, pady=6)
        top.pack(fill="x", padx=12, pady=6)
        p = st.player
        tk.Label(top, text=f"Ato {st.act} - {services.act_theme(st)}", font=self.f_h1, fg="#e5e7eb", bg="#111827").pack(side="left")
        if st.endless:
            tk.Label(top, text="MODO INFINITO", font=self.f_h2, fg="#fb923c", bg="#111827").pack(side="left", padx=8)
        tk.Label(top, text=f"HP {p.hp}/{p.max_hp}   Ouro {p.gold}   Andar {st.current_row+1}/{len(st.layers)}   Cartas {len(p.deck)}", font=self.f_body, fg="#9ca3af", bg="#111827").pack(side="right")
        mid = tk.Frame(f, bg="#0b1020")
        mid.pack(fill="both", expand=True, padx=10, pady=4)
        canvas = tk.Canvas(mid, bg="#0f172a", highlightthickness=0)
        canvas.pack(side="left", fill="both", expand=True)
        side = tk.Frame(mid, bg="#111827", width=260)
        side.pack(side="right", fill="y", padx=(8, 0))
        side.pack_propagate(False)
        tk.Label(side, text="Ações", font=self.f_h2, fg="#e5e7eb", bg="#111827").pack(pady=6)
        self.btn(side, "Ver baralho/relíquias", lambda: self.show_deck(self.show_map), bg="#374151").pack(fill="x", padx=8, pady=4)
        self.btn(side, "Arsenal e poções", self.show_arsenal, bg="#374151").pack(fill="x", padx=8, pady=4)
        weapon = p.equipped_weapon
        tk.Label(side, text=f"Arma: {weapon.short() if weapon else '-'}", font=self.f_small, fg="#93c5fd", bg="#111827", wraplength=240, justify="left").pack(anchor="w", padx=8, pady=4)
        status = services.status_text(p.statuses)
        if status:
            tk.Label(side, text=f"Status: {status}", font=self.f_small, fg="#fbbf24", bg="#111827", wraplength=240, justify="left").pack(anchor="w", padx=8, pady=2)
        if st.pending_souls or st.pending_spirits:
            tk.Label(side, text=f"Guardados: {st.pending_souls} Almas | {st.pending_spirits} Espíritos", font=self.f_small, fg="#f0abfc", bg="#111827", wraplength=240, justify="left").pack(anchor="w", padx=8, pady=2)
        self.btn(side, "Salvar e sair", self.save_quit, bg="#374151").pack(fill="x", padx=8, pady=4)
        tk.Label(side, text="Legenda:\nC Combate  E Elite\n? Evento  D Descanso\n$ Loja  T Tesouro\nB Chefe\n\nClique no nó amarelo.", font=self.f_small, fg="#9ca3af", bg="#111827", justify="left").pack(anchor="w", padx=10, pady=12)
        canvas.bind("<Configure>", lambda e: self.draw_map(canvas))
        self.after(20, lambda: self.draw_map(canvas))

    def draw_map(self, canvas: tk.Canvas):
        st = self.state
        if not st:
            return
        canvas.delete("all")
        w = max(canvas.winfo_width(), 700)
        h = max(canvas.winfo_height(), 450)
        rows = len(st.layers)
        pad_x, pad_y = 70, 45
        usable_h = max(1, h - pad_y * 2)
        step_y = usable_h / max(1, rows - 1) if rows > 1 else 0
        pos = {}
        for r, layer in enumerate(st.layers):
            y = pad_y + r * step_y
            for i in range(len(layer)):
                pos[(r, i)] = (pad_x + (i + 1) * ((w - pad_x * 2) / (len(layer) + 1)), y)
        for r, layer in enumerate(st.layers[:-1]):
            for i, node in enumerate(layer):
                x1, y1 = pos[(r, i)]
                for j in node.next_indices:
                    if (r + 1, j) in pos:
                        x2, y2 = pos[(r + 1, j)]
                        canvas.create_line(x1, y1, x2, y2, fill="#334155", width=2)
        reach = set(self.reachable())
        for r, layer in enumerate(st.layers):
            for i, node in enumerate(layer):
                x, y = pos[(r, i)]
                color = "#1f2937" if node.done else NODE_COLORS.get(node.kind, "#4b5563")
                is_reach = r == st.current_row and i in reach
                outline = "#fbbf24" if is_reach else "#64748b"
                width = 4 if is_reach else 2
                rad = 22
                tag = f"n_{r}_{i}"
                canvas.create_oval(x - rad, y - rad, x + rad, y + rad, fill=color, outline=outline, width=width, tags=tag)
                canvas.create_text(x, y, text=mapgen.SYMBOLS.get(node.kind, "?"), fill="white", font=self.f_h2, tags=tag)
                canvas.create_text(x, y + 34, text=f"{i+1}. {mapgen.NAMES.get(node.kind, node.kind)}" + (" ✓" if node.done else ""), fill="#cbd5e1", font=self.f_small, tags=tag)
                if is_reach:
                    canvas.tag_bind(tag, "<Button-1>", lambda e, idx=i: self.enter_node(idx))
                    canvas.tag_bind(tag, "<Enter>", lambda e: canvas.configure(cursor="hand2"))
                    canvas.tag_bind(tag, "<Leave>", lambda e: canvas.configure(cursor=""))

    def enter_node(self, idx: int):
        st = self.state
        if not st or idx not in self.reachable():
            return
        node = st.layers[st.current_row][idx]
        st.current_col = idx
        node.done = True
        kind = node.kind
        if kind in (mapgen.NODE_COMBAT, mapgen.NODE_ELITE, mapgen.NODE_BOSS):
            combat_kind = {mapgen.NODE_COMBAT: "normal", mapgen.NODE_ELITE: "elite", mapgen.NODE_BOSS: "boss"}[kind]
            self.start_combat(combat_kind)
        elif kind == mapgen.NODE_EVENT:
            self.show_event()
        elif kind == mapgen.NODE_REST:
            self.show_rest()
        elif kind == mapgen.NODE_SHOP:
            self.show_shop()
        elif kind == mapgen.NODE_TREASURE:
            self.treasure_site()
        else:
            self.after_node()

    def after_node(self):
        st = self.state
        if not st:
            self.show_menu()
            return
        if not st.player.alive:
            services.finish_run(st, "dead")
            self.show_defeat()
            return
        if st.game_won:
            self.show_victory()
            return
        node = st.layers[st.current_row][st.current_col] if st.current_col is not None else None
        if node and node.kind == mapgen.NODE_BOSS:
            self.show_map()
            return
        st.current_row += 1
        st.floor += 1
        self.show_map()

    def start_combat(self, kind: str):
        st = self.state
        if not st:
            return
        self.combat_setup = services.begin_combat(st, kind)
        self.combat_node_kind = kind
        self.combat_phase = "player"
        self.pending_card_idx = None
        self.show_combat()

    def show_combat(self):
        st = self.state
        if not st or not self.combat_setup:
            return
        self.clear()
        self.in_combat = True
        f = self.current
        p = st.player
        hud = tk.Frame(f, bg="#111827", padx=10, pady=6)
        hud.pack(fill="x", padx=8, pady=6)
        tk.Label(hud, text=f"{p.char_class}", font=self.f_h2, fg="#e5e7eb", bg="#111827").pack(side="left")
        hp_cv = tk.Canvas(hud, width=220, height=16, bg="#1f2937", highlightthickness=0)
        hp_cv.pack(side="left", padx=8)
        pct = max(0.0, min(1.0, p.hp / max(1, p.max_hp)))
        bar = hp_cv.create_rectangle(0, 0, 220 * pct, 16, fill="#16a34a", outline="")
        hp_text = hp_cv.create_text(110, 8, text=f"{p.hp}/{p.max_hp}", fill="white", font=self.f_small)
        tk.Label(hud, text=f"Energia {p.energy}/{p.max_energy}", font=self.f_body, fg="#60a5fa", bg="#111827").pack(side="left", padx=8)
        tk.Label(hud, text=f"Ouro {p.gold} | Escudo {p.get_status('escudo')}", font=self.f_body, fg="#fbbf24", bg="#111827").pack(side="left")
        weapon = p.equipped_weapon.short() if p.equipped_weapon else "-"
        tk.Label(hud, text=f"Arma: {weapon}", font=self.f_small, fg="#93c5fd", bg="#111827").pack(side="left", padx=8)
        status = services.status_text(p.statuses)
        if status:
            fase2 = any(getattr(enemy, "phase2", False) for enemy in self.combat_setup.enemies)
            tk.Label(hud, text=f"Status: {status}", font=self.f_small, fg="#fca5a5" if fase2 else "#fbbf24", bg="#111827").pack(side="right")
        self.fx_canvas = tk.Canvas(f, height=70, bg="#0f172a", highlightthickness=0)
        self.fx_canvas.pack(fill="x", padx=8)
        enemy_frame = tk.Frame(f, bg="#0b1020")
        enemy_frame.pack(fill="x", padx=10, pady=4)
        for index, enemy in enumerate(self.combat_setup.enemies):
            self.enemy_widget(enemy_frame, enemy, index).pack(side="left", padx=6, pady=4, fill="y")
        mid = tk.Frame(f, bg="#0b1020")
        mid.pack(fill="both", expand=True, padx=10, pady=4)
        _, log_text = self.log_box(mid, 8)
        log_text.pack(side="left", fill="both", expand=True)
        self.set_log(log_text, self.combat_setup.log)
        actions = tk.Frame(mid, bg="#111827", width=260)
        actions.pack(side="right", fill="y", padx=(8, 0))
        actions.pack_propagate(False)
        tk.Label(actions, text="Ações", font=self.f_h2, fg="#e5e7eb", bg="#111827").pack(pady=6)
        phase = {"player": "Sua vez", "target": "Escolha o alvo", "enemy": "Turno inimigo"}.get(self.combat_phase, "")
        tk.Label(actions, text=phase, font=self.f_body, fg="#fbbf24", bg="#111827").pack(pady=4)
        self.btn(actions, "Fim do turno [Espaço]", self.end_player_turn, bg="#2563eb", state="normal" if self.combat_phase == "player" else "disabled").pack(fill="x", padx=8, pady=4)
        self.btn(actions, "Ver baralho", lambda: self.show_deck(self.show_combat), bg="#374151").pack(fill="x", padx=8, pady=4)
        for slot, potion_id in enumerate(list(p.potions)):
            potion = services.POTIONS[potion_id]
            self.btn(actions, f"Usar {potion['name']}", lambda s=slot: self.use_potion(s), bg="#15803d").pack(fill="x", padx=8, pady=2)
        if self.combat_phase == "target":
            self.btn(actions, "Cancelar", self.cancel_target, bg="#7f1d1d").pack(fill="x", padx=8, pady=4)
        hand_frame = tk.Frame(f, bg="#0b1020")
        hand_frame.pack(fill="x", padx=10, pady=8)
        tk.Label(hand_frame, text="Mão (1-9 ou clique):", font=self.f_h2, fg="#e5e7eb", bg="#0b1020").pack(anchor="w")
        hand_canvas = tk.Canvas(hand_frame, height=200, bg="#0b1020", highlightthickness=0)
        hand_canvas.pack(fill="x")
        for index, card in enumerate(p.hand):
            playable = card.can_play(p.energy) and self.combat_phase == "player"
            ids = animations.draw_card(hand_canvas, card, 8 + index * 182, 4, w=174, h=186, playable=playable, controller=self.anim)
            if playable:
                for item in ids:
                    hand_canvas.tag_bind(item, "<Button-1>", lambda e, i=index: self.play_card(i))

    def log_box(self, parent, h=8):
        fr = tk.Frame(parent, bg="#111827")
        txt = tk.Text(fr, height=h, bg="#0f172a", fg="#d1d5db", wrap="word", font=self.f_small, relief="flat", padx=6, pady=6)
        txt.pack(fill="both", expand=True)
        txt.configure(state="disabled")
        return fr, txt

    def set_log(self, widget, lines: List[str]):
        widget.configure(state="normal")
        widget.delete("1.0", "end")
        widget.insert("end", "\n".join(lines[-120:]))
        widget.see("end")
        widget.configure(state="disabled")

    def enemy_widget(self, parent, enemy: Enemy, idx: int):
        fase2 = bool(getattr(enemy, "phase2", False))
        alvo = self.combat_phase == "target" and enemy.alive
        borda = "#f97316" if fase2 else ("#fbbf24" if alvo else "#374151")
        fr = tk.Frame(parent, bg="#111827", padx=6, pady=6, highlightthickness=2, highlightbackground=borda)
        cv = tk.Canvas(fr, width=220, height=130, bg="#0f172a", highlightthickness=0)
        cv.pack()
        art = animations.draw_portrait(cv, enemy, 0, 0, 220, 130, tags=(f"inimigo_{idx}",))
        self.enemy_canvas[id(enemy)] = cv
        self.enemy_art[id(enemy)] = art
        nome = enemy.name + (" - FASE 2" if fase2 else "")
        tk.Label(fr, text=nome, font=self.f_h2, fg="#fed7aa" if fase2 else "#e5e7eb", bg="#111827", wraplength=220, justify="left").pack(anchor="w")
        bar_cv = tk.Canvas(fr, width=220, height=16, bg="#1f2937", highlightthickness=0)
        bar_cv.pack(pady=2)
        pct = max(0.0, min(1.0, enemy.hp / max(1, enemy.max_hp)))
        bar = bar_cv.create_rectangle(0, 0, 220 * pct, 16, fill="#dc2626", outline="")
        text = bar_cv.create_text(110, 8, text=f"{max(0, enemy.hp)}/{enemy.max_hp}", fill="white", font=self.f_small)
        self.enemy_bar[id(enemy)] = (bar_cv, bar, text)
        status = services.status_text(enemy.statuses)
        if status:
            tk.Label(fr, text=status, font=self.f_small, fg="#fbbf24", bg="#111827", wraplength=220).pack(anchor="w")
        tk.Label(fr, text=f"Intenção: {enemy.intent_text() if enemy.alive else '-'}", font=self.f_small, fg="#93c5fd", bg="#111827", wraplength=220, justify="left").pack(anchor="w")
        if self.combat_phase == "target" and enemy.alive:
            self.btn(fr, "Selecionar alvo", lambda i=idx: self.select_target(i), bg="#b91c1c").pack(fill="x", pady=(4, 0))
        else:
            for item in art:
                cv.tag_bind(item, "<Button-1>", lambda e, i=idx: self.quick_target(i))
        return fr

    def on_key(self, event):
        if not self.in_combat or self.combat_phase != "player":
            return
        if event.keysym == "space":
            self.end_player_turn()
        elif event.char.isdigit():
            self.play_card(int(event.char) - 1)

    def quick_target(self, enemy_idx: int):
        if self.combat_phase == "target":
            self.select_target(enemy_idx)
        elif self.combat_setup:
            enemy = self.combat_setup.enemies[enemy_idx]
            if enemy.alive:
                self.combat_setup.log.append(f"Alvo: {enemy.name}.")

    def play_card(self, hand_idx: int):
        st = self.state
        if not st or not self.combat_setup or self.combat_phase != "player":
            return
        p = st.player
        if not 0 <= hand_idx < len(p.hand):
            return
        card = p.hand[hand_idx]
        if not card.can_play(p.energy):
            self.combat_setup.log.append("Energia insuficiente.")
            self.show_combat()
            return
        alive = [e for e in self.combat_setup.enemies if e.alive]
        if card.target == "inimigo" and len(alive) > 1:
            self.pending_card_idx = hand_idx
            self.combat_phase = "target"
            self.combat_setup.log.append(f"Selecione o alvo para {card.name}.")
            self.show_combat()
            return
        target = alive[0] if card.target == "inimigo" and alive else None
        self.resolve_play(hand_idx, target)

    def select_target(self, enemy_idx: int):
        if not self.combat_setup or self.combat_phase != "target" or self.pending_card_idx is None:
            return
        target = self.combat_setup.enemies[enemy_idx]
        if not target.alive:
            return
        idx = self.pending_card_idx
        self.pending_card_idx = None
        self.combat_phase = "player"
        self.resolve_play(idx, target)

    def cancel_target(self):
        self.pending_card_idx = None
        self.combat_phase = "player"
        if self.combat_setup:
            self.combat_setup.log.append("Jogada cancelada.")
        self.show_combat()

    def resolve_play(self, hand_idx: int, target: Optional[Enemy]):
        st = self.state
        if not st or not self.combat_setup:
            return
        if not 0 <= hand_idx < len(st.player.hand):
            return
        old_hp = {id(e): e.hp for e in self.combat_setup.enemies}
        result = services.resolve_card_play(st, self.combat_setup, hand_idx, target)
        self.combat_setup.log.extend(result.messages)
        self.animate_enemy_changes(old_hp)
        self.after_id = self.after(260, self.check_combat_end_or_refresh)

    def use_potion(self, slot: int):
        st = self.state
        if not st:
            return
        result = services.use_potion(st, slot, self.combat_setup)
        if self.combat_setup:
            self.combat_setup.log.extend(result.messages)
            self.show_combat()
        else:
            self.message("Poção", "\n".join(result.messages), self.show_arsenal)

    def animate_enemy_changes(self, old_hp: Dict[int, int]):
        if not self.combat_setup:
            return
        for enemy in self.combat_setup.enemies:
            before = old_hp.get(id(enemy), enemy.hp)
            after = enemy.hp
            if before == after:
                continue
            info = self.enemy_bar.get(id(enemy))
            if info:
                canvas, bar, text = info
                animations.animate_hp(canvas, bar, text, before, after, enemy.max_hp, 220, controller=self.anim)
            art_canvas = self.enemy_canvas.get(id(enemy))
            if art_canvas:
                animations.floating_text(art_canvas, 110, 60, f"-{before - after}", controller=self.anim)
                art = self.enemy_art.get(id(enemy), [])
                if art:
                    animations.flash(art_canvas, art, "#ffffff", controller=self.anim)
            if self.fx_canvas:
                animations.particles(self.fx_canvas, 640, 35, "#fbbf24", count=8, controller=self.anim)

    def end_player_turn(self):
        st = self.state
        if not st or not self.combat_setup or self.combat_phase != "player":
            return
        self.combat_phase = "enemy"
        services.end_player_turn_pre(st, self.combat_setup)
        if self.check_combat_end_or_refresh():
            return
        self.show_combat()
        if self.fx_canvas:
            animations.turn_banner(self.fx_canvas, "TURNO INIMIGO", controller=self.anim)
        self.after_id = self.after(500, self.run_enemy_phase)

    def run_enemy_phase(self):
        self.after_id = None
        st = self.state
        if not st or not self.combat_setup:
            return
        old_hp = {id(e): e.hp for e in self.combat_setup.enemies}
        services.run_enemy_phase(st, self.combat_setup)
        self.animate_enemy_changes(old_hp)
        if self.check_combat_end_or_refresh():
            return
        self.combat_phase = "player"
        self.show_combat()

    def check_combat_end_or_refresh(self) -> bool:
        st = self.state
        if not st or not self.combat_setup:
            return True
        if not st.player.alive:
            self.combat_phase = "over"
            services.finish_run(st, "dead")
            self.show_defeat()
            return True
        if not any(e.alive for e in self.combat_setup.enemies):
            self.combat_phase = "over"
            self.on_victory()
            return True
        if self.combat_phase in ("player", "target"):
            self.show_combat()
        return False

    def on_victory(self):
        st = self.state
        if not st or not self.combat_setup:
            return
        result = services.finish_combat(st, self.combat_setup, self.combat_node_kind)
        self.combat_setup.log.extend(result.messages)
        weapon = result.payload.get("weapon") if result.payload else None
        if weapon is not None:
            self.show_weapon_reward(weapon, lambda: self.after_victory_reward())
        else:
            self.after_victory_reward()

    def after_victory_reward(self):
        kind = self.combat_node_kind
        if kind == "boss":
            self.show_boss_reward()
        else:
            self.show_card_reward(elite=(kind == "elite"))

    def reward_card_widget(self, parent, card: Card, cmd):
        bg = TYPE_COLORS.get(card.ctype, "#1f2937")
        border = RARITY_COLORS.get(card.rarity, "#6b7280")
        fr = tk.Frame(parent, bg=bg, padx=8, pady=8, highlightthickness=3, highlightbackground=border, width=220, height=230)
        fr.pack_propagate(False)
        tk.Label(fr, text=f"[{card.cost}] {card.name}{'+' if card.upgraded else ''}", font=self.f_h2, fg="white", bg=bg, wraplength=200).pack()
        tk.Label(fr, text=f"{card.ctype} • {card.rarity}", font=self.f_small, fg="#d1d5db", bg=bg).pack()
        tk.Label(fr, text=card.description, font=self.f_small, fg="#e5e7eb", bg=bg, wraplength=200, justify="left").pack(pady=6, fill="both", expand=True)
        self.btn(fr, "Escolher", cmd, bg="#2563eb").pack(side="bottom", fill="x")
        return fr

    def show_card_reward(self, elite: bool):
        st = self.state
        if not st:
            return
        self.clear()
        f = self.current
        self.page_title(f, "Vitória!", "Escolha uma carta para o seu baralho")
        tk.Label(f, text=f"Ouro: {st.player.gold}  HP: {st.player.hp}/{st.player.max_hp}", font=self.f_body, fg="#9ca3af", bg="#0b1020").pack()
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=12)
        for card in services.roll_reward_choices(st, self.combat_node_kind):
            self.reward_card_widget(box, card, lambda c=card, el=elite: self.pick_reward(c, el)).pack(side="left", padx=8)
        self.btn(f, "Pular", lambda: self.after_reward(elite), bg="#374151").pack(pady=8)

    def pick_reward(self, card: Card, elite: bool):
        services.take_reward(self.state, card)
        self.after_reward(elite)

    def after_reward(self, elite: bool):
        if elite:
            self.show_relic_reward("Relíquia de Elite!", self.after_node)
        else:
            self.after_node()

    def show_relic_reward(self, title: str, back: Callable):
        st = self.state
        if not st:
            return
        result = services.elite_relic(st)
        if not result.ok:
            back()
            return
        rid = None
        for candidate, relic in services.content.RELICS.items():
            if relic["name"] in " ".join(result.messages):
                rid = candidate
                break
        self.clear()
        f = self.current
        self.page_title(f, title)
        r = services.content.RELICS.get(rid or "", {})
        tk.Label(f, text=r.get("name", "Relíquia"), font=self.f_h1, fg="#fbbf24", bg="#0b1020").pack()
        tk.Label(f, text=r.get("desc", "\n".join(result.messages)), font=self.f_body, fg="#e5e7eb", bg="#0b1020", wraplength=700).pack(pady=10)
        self.btn(f, "Continuar", back, bg="#2563eb").pack(pady=10)

    def show_boss_reward(self):
        st = self.state
        if not st:
            return
        self.clear()
        f = self.current
        self.page_title(f, "Chefe Derrotado!", "Recompensa especial")
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=12)
        for card in services.roll_reward_choices(st, "boss"):
            self.reward_card_widget(box, card, self.pick_boss_card).pack(side="left", padx=8)
        self.btn(f, "Pular", self.after_boss_card, bg="#374151").pack(pady=8)

    def pick_boss_card(self, card: Card):
        services.take_reward(self.state, card)
        self.after_boss_card()

    def after_boss_card(self):
        self.show_relic_reward("Relíquia do Chefe!", self.show_boss_victory)

    def after_boss_relic(self):
        self.show_boss_victory()

    def show_boss_victory(self):
        st = self.state
        if not st:
            return
        resultado = services.boss_victory(st)
        if resultado.terminal == "endless_offer":
            self.clear()
            f = self.current
            self.page_title(f, "Chefe Derrotado!", "O Ato 5 foi concluído")
            tk.Label(f, text="\n".join(resultado.messages), font=self.f_body, fg="#e5e7eb", bg="#0b1020", wraplength=900, justify="center").pack(pady=12)
            box = tk.Frame(f, bg="#0b1020")
            box.pack(pady=8)
            self.btn(box, "Encerrar jornada (vitória)", self.encerrar_jornada_vitoria, bg="#15803d", width=30).pack(pady=5)
            self.btn(box, "Continuar no Modo Infinito", self.continuar_modo_infinito, bg="#7c3aed", width=30).pack(pady=5)
            return
        self.message(f"Ato {st.act}", "\n".join(resultado.messages), self.show_map)

    def encerrar_jornada_vitoria(self):
        st = self.state
        if not st:
            self.show_menu()
            return
        resultado = services.finish_run(st, "won")
        self.show_victory(resultado.payload)

    def continuar_modo_infinito(self):
        st = self.state
        if not st:
            self.show_menu()
            return
        resultado = services.enter_endless_mode(st)
        self.message("Modo Infinito", "\n".join(resultado.messages), self.show_map)

    def show_weapon_reward(self, weapon, back: Callable):
        self.clear()
        f = self.current
        self.page_title(f, "Arma Encontrada!", weapon.short())
        tk.Label(f, text=f"{weapon.rarity} | {weapon.class_affinity}\n{weapon.description}", font=self.f_body, fg="#e5e7eb", bg="#0b1020", justify="center", wraplength=700).pack(pady=12)
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=8)
        actions = [
            ("Equipar", "equipar"),
            (f"Aprimorar ({services.weapon_upgrade_cost(weapon)} ouro)", "aprimorar"),
            (f"Desmontar ({weapon.salvage_value()} ouro)", "desmontar"),
            ("Guardar", "guardar"),
        ]
        for text, action in actions:
            self.btn(box, text, lambda a=action, b=back: self.choose_weapon(weapon, a, b), bg="#2563eb", width=28).pack(pady=4)

    def choose_weapon(self, weapon, action: str, back: Callable):
        result = services.resolve_weapon_choice(self.state, weapon, action)
        self.message("Arma", "\n".join(result.messages), back)

    def show_rest(self):
        st = self.state
        if not st:
            return
        self.clear()
        f = self.current
        self.page_title(f, "Descanso")
        tk.Label(f, text=f"HP: {st.player.hp}/{st.player.max_hp}", font=self.f_body, fg="#9ca3af", bg="#0b1020").pack()
        heal = max(1, int(st.player.max_hp * 0.3))
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=20)
        self.btn(box, f"Descansar (curar {heal} HP)", self.rest_heal, bg="#15803d", width=30).pack(pady=6)
        self.btn(box, "Aprimorar uma carta", self.rest_upgrade, bg="#2563eb", width=30).pack(pady=6)
        self.btn(box, "Ver baralho", lambda: self.show_deck(self.show_rest), bg="#374151", width=30).pack(pady=6)

    def rest_heal(self):
        result = services.rest_heal(self.state)
        self.message("Descanso", "\n".join(result.messages), self.after_node)

    def rest_upgrade(self):
        st = self.state
        if not st:
            return
        self.clear()
        f = self.current
        self.page_title(f, "Aprimorar Carta")
        indices = [i for i, c in enumerate(st.player.deck) if not c.upgraded]
        if not indices:
            self.btn(f, "Voltar", self.show_rest, bg="#374151").pack()
            return
        sf = ScrollFrame(f, bg="#0b1020")
        sf.pack(fill="both", expand=True, padx=20, pady=10)
        for i in indices:
            card = st.player.deck[i]
            improved = services.create_card(card.id, upgraded=True)
            row = tk.Frame(sf.inner, bg="#111827", padx=8, pady=6)
            row.pack(fill="x", pady=3)
            tk.Label(row, text=f"{card.short()}  ->  {improved.short()}", font=self.f_body, fg="#e5e7eb", bg="#111827", wraplength=850, justify="left").pack(side="left")
            self.btn(row, "Aprimorar", lambda ri=i: self.do_upgrade(ri), bg="#2563eb").pack(side="right")
        self.btn(f, "Voltar", self.show_rest, bg="#374151").pack(pady=6)

    def do_upgrade(self, idx: int):
        result = services.upgrade_card(self.state, idx)
        self.message("Aprimoramento", "\n".join(result.messages), self.after_node)

    def show_shop(self):
        st = self.state
        if not st:
            return
        self.shop_offer = services.build_shop(st)
        self.render_shop()

    def render_shop(self):
        st = self.state
        offer = self.shop_offer
        if not st or not offer:
            return
        self.clear()
        f = self.current
        p = st.player
        self.page_title(f, "Loja", f"Ouro: {p.gold}")
        sf = ScrollFrame(f, bg="#0b1020")
        sf.pack(fill="both", expand=True, padx=10, pady=6)
        tk.Label(sf.inner, text="Cartas", font=self.f_h2, fg="#e5e7eb", bg="#0b1020").pack(anchor="w")
        crow = tk.Frame(sf.inner, bg="#0b1020")
        crow.pack(fill="x", pady=4)
        for i, card in enumerate(offer.cards):
            if card is None:
                tk.Label(crow, text="Vendido", font=self.f_body, fg="#6b7280", bg="#1f2937", width=20, height=7).pack(side="left", padx=4)
                continue
            box = tk.Frame(crow, bg=TYPE_COLORS.get(card.ctype, "#1f2937"), width=165, height=180, highlightthickness=2, highlightbackground=RARITY_COLORS.get(card.rarity, "#6b7280"), padx=4, pady=4)
            box.pack(side="left", padx=4)
            box.pack_propagate(False)
            tk.Label(box, text=f"[{card.cost}] {card.name}", font=self.f_small, fg="white", bg=box["bg"], wraplength=150).pack()
            tk.Label(box, text=f"{card.ctype} • {card.rarity}\n{card.description}\n{offer.prices[i]} ouro", font=self.f_small, fg="#e5e7eb", bg=box["bg"], wraplength=150, justify="left").pack(pady=2)
            self.btn(box, "Comprar", lambda ii=i: self.buy_card(ii), bg="#2563eb", state=("normal" if p.gold >= offer.prices[i] else "disabled")).pack(side="bottom", fill="x")
        svc = tk.Frame(sf.inner, bg="#0b1020")
        svc.pack(fill="x", pady=8)
        if offer.relic:
            relic = services.content.RELICS[offer.relic]
            box = tk.Frame(svc, bg="#111827", padx=8, pady=8)
            box.pack(side="left", padx=6, fill="y")
            tk.Label(box, text=f"Relíquia: {relic['name']}\n{relic['desc']}\n{offer.relic_price} ouro", font=self.f_small, fg="#fbbf24", bg="#111827", wraplength=220, justify="left").pack()
            self.btn(box, "Comprar", self.buy_relic, bg="#2563eb", state=("normal" if p.gold >= offer.relic_price else "disabled")).pack()
        if offer.weapon:
            box = tk.Frame(svc, bg="#111827", padx=8, pady=8)
            box.pack(side="left", padx=6, fill="y")
            tk.Label(box, text=f"Arma: {offer.weapon.short()}\n{offer.weapon.description}\n{offer.weapon_price} ouro", font=self.f_small, fg="#93c5fd", bg="#111827", wraplength=220, justify="left").pack()
            self.btn(box, "Comprar", self.buy_weapon, bg="#2563eb", state=("normal" if p.gold >= offer.weapon_price else "disabled")).pack()
        if offer.potion:
            potion = services.POTIONS[offer.potion]
            box = tk.Frame(svc, bg="#111827", padx=8, pady=8)
            box.pack(side="left", padx=6, fill="y")
            tk.Label(box, text=f"Poção: {potion['name']}\n{potion['description']}\n{offer.potion_price} ouro", font=self.f_small, fg="#6ee7b7", bg="#111827", wraplength=220, justify="left").pack()
            self.btn(box, "Comprar", self.buy_potion, bg="#15803d", state=("normal" if p.gold >= offer.potion_price else "disabled")).pack()
        box = tk.Frame(svc, bg="#111827", padx=8, pady=8)
        box.pack(side="left", padx=6, fill="y")
        tk.Label(box, text=f"Serviços\nRemover carta: {offer.remove_price}\nCurar {offer.heal_amount} HP: {offer.heal_price}", font=self.f_small, fg="#e5e7eb", bg="#111827", justify="left").pack()
        self.btn(box, "Remover carta", self.shop_remove, bg="#b91c1c").pack(pady=2)
        self.btn(box, "Curar", self.shop_heal, bg="#15803d").pack(pady=2)
        self.btn(f, "Sair da loja", self.after_node, bg="#2563eb").pack(pady=10)

    def buy_card(self, index: int):
        services.buy_shop_card(self.state, self.shop_offer, index)
        self.render_shop()

    def buy_relic(self):
        services.buy_shop_relic(self.state, self.shop_offer)
        self.render_shop()

    def buy_weapon(self):
        services.buy_shop_weapon(self.state, self.shop_offer)
        self.render_shop()

    def buy_potion(self):
        services.buy_shop_potion(self.state, self.shop_offer)
        self.render_shop()

    def shop_remove(self):
        st = self.state
        if not st or not self.shop_offer or st.player.gold < self.shop_offer.remove_price:
            return
        self.clear()
        f = self.current
        self.page_title(f, "Remover carta", f"Custo: {self.shop_offer.remove_price} ouro")
        sf = ScrollFrame(f, bg="#0b1020")
        sf.pack(fill="both", expand=True, padx=20, pady=10)
        for i, card in enumerate(st.player.deck):
            row = tk.Frame(sf.inner, bg="#111827", padx=8, pady=6)
            row.pack(fill="x", pady=3)
            tk.Label(row, text=card.short(), font=self.f_body, fg="#e5e7eb", bg="#111827", wraplength=850, justify="left").pack(side="left")
            self.btn(row, "Remover", lambda ri=i: self.do_remove(ri), bg="#b91c1c").pack(side="right")
        self.btn(f, "Cancelar", self.render_shop, bg="#374151").pack(pady=6)

    def do_remove(self, idx: int):
        services.shop_remove(self.state, self.shop_offer, idx)
        self.render_shop()

    def shop_heal(self):
        services.shop_heal(self.state, self.shop_offer)
        self.render_shop()

    def show_event(self):
        st = self.state
        if not st:
            return
        ev = services.roll_event(st)
        self.clear()
        f = self.current
        self.page_title(f, f"Evento: {ev.name}")
        tk.Label(f, text=ev.text, font=self.f_body, fg="#d1d5db", bg="#0b1020", wraplength=900, justify="center").pack(pady=12)
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=10)
        for option in ev.options:
            self.btn(box, option["label"], lambda o=option: self.resolve_event(o), bg="#374151", width=72).pack(pady=4)

    def resolve_event(self, option: Dict[str, Any]):
        result = services.resolve_event(self.state, option)
        self.message("Resultado do Evento", "\n".join(result.messages), self.after_node)

    def treasure_site(self):
        st = self.state
        if not st:
            return
        self.clear()
        f = self.current
        self.page_title(f, "Tesouro", "Você encontra um baú esquecido pelo tempo.")
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=18)
        for escolha, rotulo in services.TREASURE_OPTIONS.items():
            self.btn(box, rotulo, lambda c=escolha: self.resolve_treasure_choice(c), bg="#b45309", width=30).pack(pady=5)

    def resolve_treasure_choice(self, choice: str):
        st = self.state
        if not st:
            self.show_menu()
            return
        resultado = services.resolve_treasure(st, choice)
        self.message("Tesouro", "\n".join(resultado.messages), self.after_node)

    def show_deck(self, back: Callable):
        st = self.state
        if not st:
            return
        self.clear()
        f = self.current
        self.page_title(f, "Baralho, Arsenal e Relíquias")
        top = tk.Frame(f, bg="#0b1020")
        top.pack(fill="x", padx=12)
        p = st.player
        weapon = p.equipped_weapon.short() if p.equipped_weapon else "-"
        tk.Label(top, text=f"Cartas: {len(p.deck)}   HP {p.hp}/{p.max_hp}   Ouro {p.gold}   Arma: {weapon}", font=self.f_body, fg="#9ca3af", bg="#0b1020").pack(side="left")
        body = tk.Frame(f, bg="#0b1020")
        body.pack(fill="both", expand=True, padx=10, pady=6)
        left = ScrollFrame(body, bg="#0b1020")
        left.pack(side="left", fill="both", expand=True)
        right = tk.Frame(body, bg="#111827", width=340)
        right.pack(side="right", fill="y", padx=(8, 0))
        right.pack_propagate(False)
        tk.Label(right, text="Relíquias", font=self.f_h2, fg="#e5e7eb", bg="#111827").pack(pady=6)
        for rid in p.relics:
            relic = services.content.RELICS.get(rid, {"name": rid, "desc": ""})
            tk.Label(right, text=f"• {relic['name']}: {relic['desc']}", font=self.f_small, fg="#fbbf24", bg="#111827", wraplength=310, justify="left").pack(anchor="w", padx=6)
        tk.Label(right, text="Armas", font=self.f_h2, fg="#e5e7eb", bg="#111827").pack(pady=6)
        for item in p.weapons:
            tk.Label(right, text=f"• {item.short()}", font=self.f_small, fg="#93c5fd", bg="#111827", wraplength=310, justify="left").pack(anchor="w", padx=6)
        tk.Label(right, text="Poções", font=self.f_h2, fg="#e5e7eb", bg="#111827").pack(pady=6)
        for potion_id in p.potions:
            tk.Label(right, text=f"• {services.POTIONS[potion_id]['name']}", font=self.f_small, fg="#6ee7b7", bg="#111827", wraplength=310, justify="left").pack(anchor="w", padx=6)
        status = services.status_text(p.statuses) or "-"
        info = (
            f"Essência: {st.meta.essence}\nCorridas: {st.meta.runs}\nVitórias: {st.meta.wins}\n"
            f"Status: {status}\nAlmas guardadas: {st.pending_souls}\nEspíritos guardados: {st.pending_spirits}"
        )
        tk.Label(right, text=info, font=self.f_small, fg="#fbbf24", bg="#111827", justify="left", wraplength=310).pack(anchor="w", padx=6, pady=8)
        for card in p.deck:
            row = tk.Frame(left.inner, bg=TYPE_COLORS.get(card.ctype, "#1f2937"), padx=6, pady=4)
            row.pack(fill="x", pady=2)
            tk.Label(row, text=card.short() + f"  [{card.rarity}]", font=self.f_small, fg="#e5e7eb", bg=row["bg"], anchor="w", justify="left", wraplength=760).pack(fill="x")
        self.btn(f, "Voltar", back, bg="#2563eb").pack(pady=8)

    def show_arsenal(self, back: Optional[Callable] = None):
        st = self.state
        if not st:
            return
        back = back or self.show_map
        self.clear()
        f = self.current
        self.page_title(f, "Arsenal e Poções")
        p = st.player
        tk.Label(f, text=f"Equipada: {p.equipped_weapon.short() if p.equipped_weapon else '-'}", font=self.f_body, fg="#93c5fd", bg="#0b1020").pack()
        sf = ScrollFrame(f, bg="#0b1020")
        sf.pack(fill="both", expand=True, padx=20, pady=10)
        if not p.weapons:
            tk.Label(sf.inner, text="Nenhuma arma no arsenal.", font=self.f_body, fg="#6b7280", bg="#0b1020").pack()
        for i, weapon in enumerate(p.weapons):
            row = tk.Frame(sf.inner, bg="#111827", padx=8, pady=6)
            row.pack(fill="x", pady=3)
            tk.Label(row, text=f"{weapon.short()} - {weapon.description}", font=self.f_body, fg="#e5e7eb", bg="#111827", wraplength=780, justify="left").pack(side="left")
            self.btn(row, "Equipar", lambda wi=i: self.arsenal_action(wi, "equipar", back), bg="#2563eb").pack(side="right", padx=2)
            self.btn(row, f"Aprimorar ({services.weapon_upgrade_cost(weapon)})", lambda wi=i: self.arsenal_action(wi, "aprimorar", back), bg="#b45309").pack(side="right", padx=2)
            self.btn(row, f"Desmontar ({weapon.salvage_value()})", lambda wi=i: self.arsenal_action(wi, "desmontar", back), bg="#7f1d1d").pack(side="right", padx=2)
        tk.Label(sf.inner, text="Poções", font=self.f_h2, fg="#e5e7eb", bg="#0b1020").pack(anchor="w", pady=(12, 4))
        for slot, potion_id in enumerate(p.potions):
            potion = services.POTIONS[potion_id]
            row = tk.Frame(sf.inner, bg="#111827", padx=8, pady=6)
            row.pack(fill="x", pady=3)
            tk.Label(row, text=f"{potion['name']} - {potion['description']}", font=self.f_body, fg="#e5e7eb", bg="#111827").pack(side="left")
            self.btn(row, "Usar", lambda s=slot: self.arsenal_potion(s, back), bg="#15803d").pack(side="right")
        self.btn(f, "Voltar", back, bg="#2563eb").pack(pady=8)

    def equip_weapon(self, weapon):
        if not self.state:
            return
        services.equip_weapon(self.state.player, weapon)

    def arsenal_action(self, index: int, action: str, back: Callable):
        weapon = self.state.player.weapons[index]
        result = services.resolve_weapon_choice(self.state, weapon, action)
        self.message("Arsenal", "\n".join(result.messages), lambda: self.show_arsenal(back))

    def arsenal_potion(self, slot: int, back: Callable):
        result = services.use_potion(self.state, slot)
        self.message("Poção", "\n".join(result.messages), lambda: self.show_arsenal(back))

    def show_sanctuary(self):
        self.clear()
        f = self.current
        meta = load_meta()
        self.page_title(f, "Santuário Arcano", "Meta-progressão entre jornadas")
        tk.Label(f, text=f"Essência: {meta.essence} | Corridas: {meta.runs} | Vitórias: {meta.wins} | Abates: {meta.kills}", font=self.f_body, fg="#fbbf24", bg="#0b1020").pack()
        box = tk.Frame(f, bg="#0b1020")
        box.pack(pady=20)
        upgrades = [
            ("vida", "+5 HP inicial"),
            ("ouro", "+15 Ouro inicial"),
            ("drop", "+10% chance de drop"),
            ("lendaria", "Desbloquear armas lendárias"),
        ]
        for key, text in upgrades:
            level = meta.upgrades.get(key, 0)
            cost = meta.upgrade_cost(key)
            label = f"{text} (nível {level}, {cost} essência)"
            self.btn(box, label, lambda k=key: self.buy_meta_upgrade(k), bg="#b45309", width=48).pack(pady=5)
        self.btn(f, "Voltar", self.show_menu, bg="#374151").pack(pady=10)

    def buy_meta_upgrade(self, key: str):
        meta = load_meta()
        if not meta.apply_upgrade(key):
            self.message("Santuário Arcano", "Essência insuficiente.", self.show_sanctuary)
            return
        save_meta(meta)
        self.message("Santuário Arcano", "Aprimoramento adquirido!", self.show_sanctuary)

    def open_multiplayer(self):
        MultiplayerMenu(self, self.start_multiplayer)

    def start_multiplayer(self, game: MultiplayerGame):
        self.clear()
        self.state = None
        self.mp_game = game
        f = self.current
        modos = {"local": "Local", "lan": "LAN", "hotseat": "Local"}
        tipo = "PvP" if game.pvp else "Co-op"
        self.page_title(f, "Multijogador", f"Modo {modos.get(game.mode, game.mode)} - {tipo}")
        wrapper = tk.Frame(f, bg="#0b1020")
        wrapper.pack(fill="both", expand=True, padx=16, pady=8)
        self.mp_hud = MultiplayerHUD(wrapper, game, self.show_menu)
        self.mp_hud.pack(side="left", fill="both", expand=True)
        actions = tk.Frame(wrapper, bg="#111827", width=240)
        actions.pack(side="right", fill="y", padx=(10, 0))
        actions.pack_propagate(False)
        tk.Label(actions, text="Ações rápidas", font=self.f_h2, fg="#e5e7eb", bg="#111827").pack(pady=6)
        self.btn(actions, "Jogar carta 1", lambda: self.mp_play(0), bg="#2563eb").pack(fill="x", padx=8, pady=4)
        self.btn(actions, "Passar turno", self.mp_end_turn, bg="#374151").pack(fill="x", padx=8, pady=4)
        self.btn(actions, "Usar poção", self.mp_potion, bg="#15803d").pack(fill="x", padx=8, pady=4)
        self.btn(actions, "Escolher recompensa", self.mp_open_draft, bg="#7c3aed").pack(fill="x", padx=8, pady=4)
        self.mp_draft_frame = tk.Frame(actions, bg="#111827")
        self.mp_draft_frame.pack(fill="x", padx=8, pady=6)

    def _mp_alvo(self) -> Optional[int]:
        if not self.mp_game:
            return None
        state = self.mp_game.state
        ativo = state.active_index
        if state.pvp:
            for indice, player in enumerate(state.players):
                if indice != ativo and player.hp > 0:
                    return indice
            return None
        for indice, enemy in enumerate(state.enemies):
            if int(enemy.get("hp", 0)) > 0:
                return indice
        return None

    def _mp_apos_acao(self, resultado):
        if self.mp_hud:
            self.mp_hud._mostrar_resultado(resultado)
            self.mp_hud.refresh()

    def mp_play(self, hand_index: int):
        if not self.mp_game:
            return
        self.mp_game.poll()
        ativo = self.mp_game.state.active_index
        payload = {"type": "play_card", "player_index": ativo, "hand_index": hand_index}
        alvo = self._mp_alvo()
        if alvo is not None:
            payload["target_index"] = alvo
        self._mp_apos_acao(self.mp_game.action(payload))

    def mp_end_turn(self):
        if not self.mp_game:
            return
        self.mp_game.poll()
        ativo = self.mp_game.state.active_index
        self._mp_apos_acao(self.mp_game.action({"type": "end_turn", "player_index": ativo}))

    def mp_potion(self):
        if not self.mp_game:
            return
        self.mp_game.poll()
        ativo = self.mp_game.state.active_index
        self._mp_apos_acao(self.mp_game.action({"type": "use_potion", "player_index": ativo, "slot": 0}))

    def mp_open_draft(self):
        if not self.mp_game or not self.mp_draft_frame:
            return
        for child in list(self.mp_draft_frame.winfo_children()):
            child.destroy()
        opcoes = list(self.mp_game.state.draft_options) or list(MULTIPLAYER_CARDS)[:3]
        for card_id in opcoes:
            nome = MULTIPLAYER_CARDS.get(card_id, {}).get("name", card_id)
            self.btn(self.mp_draft_frame, f"Escolher {nome}", lambda cid=card_id: self.mp_draft(cid), bg="#7c3aed").pack(fill="x", pady=2)

    def mp_draft(self, card_id: str):
        if not self.mp_game:
            return
        ativo = self.mp_game.state.active_index
        self._mp_apos_acao(self.mp_game.action({"type": "draft", "player_index": ativo, "card_id": card_id}))

    def save_quit(self):
        if self.state:
            services.save.save_game(services.serialize_state(self.state))
        self.show_menu()

    def show_defeat(self):
        self.state = None
        self.message("Derrota", "Sua jornada termina aqui... mas as cartas aguardam um novo herói.", self.show_menu)

    def show_victory(self, summary: Optional[Dict[str, Any]] = None):
        if summary is None and self.state:
            summary = services.finish_run(self.state, "won").payload
        self.state = None
        if summary:
            rotulos = {
                "outcome": "Desfecho",
                "classe": "Classe",
                "ato": "Ato",
                "hp": "HP",
                "max_hp": "HP máximo",
                "ouro": "Ouro",
                "cartas": "Cartas",
                "relinquias": "Relíquias",
                "essencia": "Essência",
                "melhor_ato_infinito": "Melhor ato infinito",
            }
            valores = {"won": "Vitória", "dead": "Derrota"}
            text = "\n".join(f"{rotulos.get(key, str(key).capitalize())}: {valores.get(value, value)}" for key, value in summary.items())
        else:
            text = "Você derrotou a Deusa da Morte!"
        self.message("Vitória!", text, self.show_menu)


def run_gui():
    GameGUI().mainloop()
