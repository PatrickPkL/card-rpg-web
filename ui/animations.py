from __future__ import annotations

import math
import random
import tkinter as tk

_RARITY_COLORS = {
    "comum": "#6b7280",
    "incomum": "#2563eb",
    "rara": "#d97706",
}

_TYPE_COLORS = {
    "ataque": "#7f1d1d",
    "defesa": "#1e3a8a",
    "habilidade": "#14532d",
    "poder": "#581c87",
}

_PORTRAIT_PALETTES = (
    ("#4c1d95", "#c4b5fd"),
    ("#064e3b", "#6ee7b7"),
    ("#7c2d12", "#fdba74"),
    ("#1e3a8a", "#93c5fd"),
    ("#831843", "#f9a8d4"),
    ("#78350f", "#fde68a"),
)


class AnimationController:
    def __init__(self) -> None:
        self._jobs: dict[str, tuple[tk.Misc, str]] = {}
        self._sequencia = 0

    def schedule(self, widget, delay_ms, callback) -> str:
        try:
            self._sequencia += 1
            ident = f"animacao_{self._sequencia}"
            atraso = widget.after(max(0, int(delay_ms)), lambda: self._run(ident, callback))
            self._jobs[ident] = (widget, atraso)
            return ident
        except tk.TclError:
            return ""

    def cancel_all(self) -> None:
        for widget, atraso in list(self._jobs.values()):
            try:
                widget.after_cancel(atraso)
            except tk.TclError:
                pass
        self._jobs.clear()

    def _run(self, id, callback) -> None:
        self._jobs.pop(id, None)
        try:
            callback()
        except tk.TclError:
            pass


def _parse_color(valor: str) -> tuple[int, int, int] | None:
    texto = str(valor).strip()
    if not texto.startswith("#"):
        return None
    texto = texto[1:]
    if len(texto) == 3:
        texto = "".join(caracter * 2 for caracter in texto)
    if len(texto) != 6:
        return None
    try:
        return (int(texto[0:2], 16), int(texto[2:4], 16), int(texto[4:6], 16))
    except ValueError:
        return None


def _lerp_color(inicio: str, fim: str, fator: float) -> str:
    a = _parse_color(inicio)
    b = _parse_color(fim)
    if a is None or b is None:
        return str(inicio)
    f = max(0.0, min(1.0, float(fator)))
    canais = tuple(int(a[i] + (b[i] - a[i]) * f) for i in range(3))
    return f"#{canais[0]:02x}{canais[1]:02x}{canais[2]:02x}"


def _canvas_bg(canvas: tk.Canvas) -> str:
    try:
        valor = str(canvas["bg"])
    except tk.TclError:
        return "#0f172a"
    if _parse_color(valor) is not None:
        return valor
    try:
        vermelho, verde, azul = canvas.winfo_rgb(valor)
        return f"#{vermelho // 257:02x}{verde // 257:02x}{azul // 257:02x}"
    except tk.TclError:
        return "#0f172a"


def _star_points(cx: float, cy: float, externo: float, interno: float, pontas: int = 5) -> list[float]:
    pontos: list[float] = []
    for i in range(pontas * 2):
        angulo = -math.pi / 2 + i * math.pi / pontas
        raio = externo if i % 2 == 0 else interno
        pontos.extend((cx + math.cos(angulo) * raio, cy + math.sin(angulo) * raio))
    return pontos


def _octagon(x: float, y: float, w: float, h: float, corte: float) -> list[float]:
    return [
        x + corte, y,
        x + w - corte, y,
        x + w, y + corte,
        x + w, y + h - corte,
        x + w - corte, y + h,
        x + corte, y + h,
        x, y + h - corte,
        x, y + corte,
    ]


def _icon(canvas: tk.Canvas, ctype: str, cx: float, cy: float, tamanho: float, tags: tuple, borda: str) -> list[int]:
    ids: list[int] = []
    s = max(8.0, float(tamanho) / 2)
    if ctype == "ataque":
        lâmina = [
            cx, cy - s,
            cx + s * 0.24, cy - s * 0.28,
            cx + s * 0.12, cy + s * 0.5,
            cx - s * 0.12, cy + s * 0.5,
            cx - s * 0.24, cy - s * 0.28,
        ]
        ids.append(canvas.create_polygon(lâmina, fill="#e5e7eb", outline=borda, width=2, tags=tags))
        ids.append(canvas.create_line(cx - s * 0.62, cy + s * 0.3, cx + s * 0.62, cy + s * 0.3, fill="#fbbf24", width=4, tags=tags))
        ids.append(canvas.create_line(cx, cy + s * 0.48, cx, cy + s * 0.92, fill="#fbbf24", width=4, tags=tags))
    elif ctype == "defesa":
        escudo = [
            cx, cy - s,
            cx + s * 0.88, cy - s * 0.62,
            cx + s * 0.7, cy + s * 0.38,
            cx, cy + s,
            cx - s * 0.7, cy + s * 0.38,
            cx - s * 0.88, cy - s * 0.62,
        ]
        ids.append(canvas.create_polygon(escudo, fill="#93c5fd", outline="#dbeafe", width=2, tags=tags))
        ids.append(canvas.create_line(cx, cy - s * 0.62, cx, cy + s * 0.62, fill="#1e3a8a", width=2, tags=tags))
        ids.append(canvas.create_line(cx - s * 0.5, cy, cx + s * 0.5, cy, fill="#1e3a8a", width=2, tags=tags))
    elif ctype == "habilidade":
        ids.append(canvas.create_rectangle(cx - s * 0.7, cy - s * 0.78, cx + s * 0.7, cy + s * 0.78, fill="#fef3c7", outline="#b45309", width=2, tags=tags))
        ids.append(canvas.create_oval(cx - s * 0.94, cy - s * 0.96, cx - s * 0.46, cy - s * 0.6, fill="#fcd34d", outline="#b45309", tags=tags))
        ids.append(canvas.create_oval(cx + s * 0.46, cy + s * 0.6, cx + s * 0.94, cy + s * 0.96, fill="#fcd34d", outline="#b45309", tags=tags))
        ids.append(canvas.create_line(cx - s * 0.42, cy - s * 0.3, cx + s * 0.42, cy - s * 0.3, fill="#92400e", width=2, tags=tags))
        ids.append(canvas.create_line(cx - s * 0.42, cy + s * 0.1, cx + s * 0.2, cy + s * 0.1, fill="#92400e", width=2, tags=tags))
        ids.append(canvas.create_line(cx - s * 0.42, cy + s * 0.45, cx + s * 0.42, cy + s * 0.45, fill="#92400e", width=2, tags=tags))
    else:
        estrela = _star_points(cx, cy, s, s * 0.44)
        ids.append(canvas.create_polygon(estrela, fill="#fde68a", outline="#fbbf24", width=2, tags=tags))
        ids.append(canvas.create_oval(cx - s * 0.16, cy - s * 0.16, cx + s * 0.16, cy + s * 0.16, fill="#ffffff", outline="", tags=tags))
    return ids


def _restaurar_pack(widget, info: dict) -> None:
    opcoes = {}
    for chave, valor in info.items():
        opcoes["in_" if chave == "in" else chave] = valor
    widget.pack(**opcoes)


def _restaurar_grid(widget, info: dict) -> None:
    opcoes = {}
    for chave, valor in info.items():
        opcoes["in_" if chave == "in" else chave] = valor
    widget.grid(**opcoes)


def draw_card(
    canvas: tk.Canvas,
    card,
    x: int,
    y: int,
    w: int = 180,
    h: int = 180,
    playable: bool = True,
    controller: AnimationController | None = None,
    tags: tuple[str, ...] = (),
) -> list[int]:
    ids: list[int] = []
    try:
        ctype = str(getattr(card, "ctype", "habilidade")).lower()
        raridade = str(getattr(card, "rarity", "comum")).lower()
        borda = _RARITY_COLORS.get(raridade, "#6b7280")
        fundo = _TYPE_COLORS.get(ctype, "#1f2937")
        grupo = f"_carta_{id(canvas)}_{id(card)}_{x}_{y}"
        minhas_tags = tuple(tags) + (grupo,)
        corte = max(6.0, w * 0.09)

        ids.append(canvas.create_polygon(_octagon(x, y, w, h, corte), fill="#0b1020", outline=borda, width=3, tags=minhas_tags))
        ids.append(canvas.create_polygon(_octagon(x + 5, y + 5, w - 10, h - 10, max(4.0, corte * 0.7)), fill=fundo, outline="#1f2937", width=1, tags=minhas_tags))

        ids.append(canvas.create_oval(x + 6, y + 4, x + 38, y + 36, fill="#2563eb", outline="#dbeafe", width=2, tags=minhas_tags))
        ids.append(canvas.create_text(x + 22, y + 20, text=str(getattr(card, "cost", 0)), fill="#ffffff", font=("Segoe UI", 12, "bold"), tags=minhas_tags))

        bx1, bx2 = x + 42, x + w - 8
        ids.append(canvas.create_rectangle(bx1, y + 8, bx2, y + 30, fill=borda, outline="", tags=minhas_tags))
        ids.append(canvas.create_text((bx1 + bx2) / 2, y + 19, text=f"{getattr(card, 'rarity', 'comum')} • {getattr(card, 'ctype', 'habilidade')}", fill="#ffffff", font=("Segoe UI", 8, "bold"), tags=minhas_tags))

        cx = x + w / 2
        ids.extend(_icon(canvas, ctype, cx, y + h * 0.4, min(w, h) * 0.24, minhas_tags, borda))
        nome = f"{getattr(card, 'name', 'Carta')}{'+' if getattr(card, 'upgraded', False) else ''}"
        ids.append(canvas.create_text(cx, y + h * 0.57, text=nome, fill="#f9fafb", font=("Segoe UI", 10, "bold"), width=w - 14, justify="center", tags=minhas_tags))
        ids.append(canvas.create_text(cx, y + h * 0.67, text=str(getattr(card, "description", "")), fill="#e5e7eb", font=("Segoe UI", 8), width=w - 16, justify="left", anchor="n", tags=minhas_tags))

        if not playable:
            ids.append(canvas.create_rectangle(x + 6, y + 6, x + w - 6, y + h - 6, fill="#0b1020", stipple="gray50", outline="", tags=minhas_tags))
            ids.append(canvas.create_text(cx, y + h * 0.88, text="Sem energia", fill="#fca5a5", font=("Segoe UI", 9, "bold"), tags=minhas_tags))

        if playable:
            elevado = {"ativo": False}

            def entrar(event=None) -> None:
                try:
                    if not elevado["ativo"]:
                        canvas.move(grupo, 0, -6)
                        elevado["ativo"] = True
                    canvas.configure(cursor="hand2")
                except tk.TclError:
                    pass

            def sair(event=None) -> None:
                try:
                    if elevado["ativo"]:
                        canvas.move(grupo, 0, 6)
                        elevado["ativo"] = False
                    canvas.configure(cursor="")
                except tk.TclError:
                    pass

            canvas.tag_bind(grupo, "<Enter>", entrar)
            canvas.tag_bind(grupo, "<Leave>", sair)

        return ids
    except tk.TclError:
        return ids


def draw_portrait(
    canvas: tk.Canvas,
    enemy,
    x: int,
    y: int,
    w: int = 220,
    h: int = 120,
    tags: tuple[str, ...] = (),
) -> list[int]:
    ids: list[int] = []
    try:
        eid = str(getattr(enemy, "id", "") or "").lower()
        chefe = bool(getattr(enemy, "is_boss", False))
        fase2 = bool(getattr(enemy, "phase2", False))
        paleta = _PORTRAIT_PALETTES[sum(ord(caracter) for caracter in eid) % len(_PORTRAIT_PALETTES)]
        escuro, claro = paleta
        cor_borda = "#f97316" if fase2 else ("#fbbf24" if chefe else "#334155")
        grupo = f"_retrato_{id(canvas)}_{id(enemy)}_{x}_{y}"
        minhas_tags = tuple(tags) + (grupo,)
        corte = max(6.0, h * 0.12)
        cx = x + w / 2
        cy = y + h * 0.5
        raio = min(w * 0.18, h * 0.32)

        ids.append(canvas.create_polygon(_octagon(x, y, w, h, corte), fill="#0f172a", outline=cor_borda, width=4 if fase2 else (3 if chefe else 2), tags=minhas_tags))
        ids.append(canvas.create_oval(cx - raio * 1.9, cy - raio * 1.9, cx + raio * 1.9, cy + raio * 1.9, fill=escuro, outline="", tags=minhas_tags))

        if "dragao" in eid or "quimera" in eid or "hidra" in eid:
            asa_esq = [cx - raio * 0.7, cy, cx - raio * 2.2, cy - raio * 1.1, cx - raio * 1.9, cy + raio * 0.9]
            asa_dir = [cx + raio * 0.7, cy, cx + raio * 2.2, cy - raio * 1.1, cx + raio * 1.9, cy + raio * 0.9]
            ids.append(canvas.create_polygon(asa_esq, fill=claro, outline=escuro, tags=minhas_tags))
            ids.append(canvas.create_polygon(asa_dir, fill=claro, outline=escuro, tags=minhas_tags))
            chifre_esq = [cx - raio * 0.8, cy - raio * 0.7, cx - raio * 1.1, cy - raio * 1.5, cx - raio * 0.3, cy - raio * 0.9]
            chifre_dir = [cx + raio * 0.8, cy - raio * 0.7, cx + raio * 1.1, cy - raio * 1.5, cx + raio * 0.3, cy - raio * 0.9]
            ids.append(canvas.create_polygon(chifre_esq, fill="#fef3c7", outline=escuro, tags=minhas_tags))
            ids.append(canvas.create_polygon(chifre_dir, fill="#fef3c7", outline=escuro, tags=minhas_tags))
        elif "morcego" in eid or "harpia" in eid or "aranha" in eid:
            ids.append(canvas.create_polygon([cx - raio * 0.5, cy, cx - raio * 2, cy - raio * 0.8, cx - raio * 1.6, cy + raio * 0.7], fill=claro, outline=escuro, tags=minhas_tags))
            ids.append(canvas.create_polygon([cx + raio * 0.5, cy, cx + raio * 2, cy - raio * 0.8, cx + raio * 1.6, cy + raio * 0.7], fill=claro, outline=escuro, tags=minhas_tags))
        elif "cavaleiro" in eid or "golem" in eid or "rei" in eid:
            ids.append(canvas.create_rectangle(cx - raio * 0.95, cy - raio * 1.25, cx + raio * 0.95, cy - raio * 0.35, fill="#9ca3af", outline="#e5e7eb", width=2, tags=minhas_tags))
            ids.append(canvas.create_polygon([cx - raio * 0.35, cy - raio * 1.25, cx, cy - raio * 1.55, cx + raio * 0.35, cy - raio * 1.25], fill="#fbbf24", outline="", tags=minhas_tags))

        if "slime" in eid:
            ids.append(canvas.create_oval(cx - raio, cy - raio * 0.6, cx + raio, cy + raio, fill=claro, outline="#d1fae5", width=2, tags=minhas_tags))
            ids.append(canvas.create_oval(cx - raio * 0.5, cy - raio * 0.75, cx - raio * 0.1, cy - raio * 0.35, fill="#f0fdfa", outline="", tags=minhas_tags))
            ids.append(canvas.create_oval(cx + raio * 0.2, cy - raio * 0.9, cx + raio * 0.5, cy - raio * 0.6, fill="#f0fdfa", outline="", tags=minhas_tags))
        else:
            ids.append(canvas.create_oval(cx - raio * 0.85, cy - raio * 0.9, cx + raio * 0.85, cy + raio * 0.9, fill=claro, outline="#f8fafc", width=2, tags=minhas_tags))
            if "rato" in eid or "lobo" in eid:
                ids.append(canvas.create_polygon([cx - raio * 0.75, cy - raio * 0.6, cx - raio * 1.05, cy - raio * 1.25, cx - raio * 0.25, cy - raio * 0.85], fill=claro, outline=escuro, tags=minhas_tags))
                ids.append(canvas.create_polygon([cx + raio * 0.75, cy - raio * 0.6, cx + raio * 1.05, cy - raio * 1.25, cx + raio * 0.25, cy - raio * 0.85], fill=claro, outline=escuro, tags=minhas_tags))

        ids.append(canvas.create_oval(cx - raio * 0.5, cy - raio * 0.35, cx - raio * 0.18, cy - raio * 0.05, fill="#111827", outline="", tags=minhas_tags))
        ids.append(canvas.create_oval(cx + raio * 0.18, cy - raio * 0.35, cx + raio * 0.5, cy - raio * 0.05, fill="#111827", outline="", tags=minhas_tags))
        ids.append(canvas.create_oval(cx - raio * 0.42, cy - raio * 0.3, cx - raio * 0.32, cy - raio * 0.2, fill="#fca5a5", outline="", tags=minhas_tags))
        ids.append(canvas.create_oval(cx + raio * 0.28, cy - raio * 0.3, cx + raio * 0.38, cy - raio * 0.2, fill="#fca5a5", outline="", tags=minhas_tags))
        ids.append(canvas.create_line(cx - raio * 0.35, cy + raio * 0.42, cx + raio * 0.35, cy + raio * 0.42, fill="#111827", width=2, tags=minhas_tags))

        if chefe:
            coroa = [
                cx - raio * 0.8, cy - raio * 1.15,
                cx - raio * 0.55, cy - raio * 1.75,
                cx - raio * 0.25, cy - raio * 1.25,
                cx, cy - raio * 1.9,
                cx + raio * 0.25, cy - raio * 1.25,
                cx + raio * 0.55, cy - raio * 1.75,
                cx + raio * 0.8, cy - raio * 1.15,
            ]
            ids.append(canvas.create_polygon(coroa, fill="#fbbf24", outline="#fef3c7", width=2, tags=minhas_tags))

        nome = str(getattr(enemy, "name", "Inimigo"))
        if chefe:
            nome += " - Chefe"
        if fase2:
            nome += " - FASE 2"
            ids.append(canvas.create_rectangle(x + 6, y + 5, x + 66, y + 23, fill="#7c2d12", outline="#fb923c", width=2, tags=minhas_tags))
            ids.append(canvas.create_text(x + 36, y + 14, text="FASE 2", fill="#fed7aa", font=("Segoe UI", 8, "bold"), tags=minhas_tags))
        ids.append(canvas.create_text(cx, y + h - 13, text=nome, fill="#fed7aa" if fase2 else "#e5e7eb", font=("Segoe UI", 9, "bold"), width=w - 12, tags=minhas_tags))
        return ids
    except tk.TclError:
        return ids


def animate_hp(
    canvas: tk.Canvas,
    bar_id: int,
    text_id: int,
    old_hp: int,
    new_hp: int,
    max_hp: int,
    width: int,
    duration_ms: int = 260,
    controller=None,
) -> None:
    controle = controller or AnimationController()
    try:
        coords = canvas.coords(bar_id)
        if len(coords) < 4:
            return
        x1, y1, y2 = float(coords[0]), float(coords[1]), float(coords[3])
        limite = max(1, int(max_hp))
        inicio = max(0, min(int(old_hp), limite))
        fim = max(0, min(int(new_hp), limite))
        passos = max(1, min(30, int(duration_ms) // 20))
        atraso = max(1, int(duration_ms) // passos)

        def quadro(valor: float) -> None:
            try:
                fracao = max(0.0, min(1.0, valor / limite))
                canvas.coords(bar_id, x1, y1, x1 + width * fracao, y2)
                cor = "#16a34a" if fracao > 0.5 else ("#f59e0b" if fracao > 0.25 else "#dc2626")
                canvas.itemconfigure(bar_id, fill=cor)
                canvas.itemconfigure(text_id, text=f"{int(round(valor))}/{limite}")
            except tk.TclError:
                pass

        def passo_atual(i: int) -> None:
            valor = inicio + (fim - inicio) * (i / passos)
            quadro(valor)
            if i >= passos:
                return
            controle.schedule(canvas, atraso, lambda: passo_atual(i + 1))

        passo_atual(0)
    except tk.TclError:
        return


def floating_text(canvas, x, y, text, color="#fca5a5", controller=None) -> None:
    controle = controller or AnimationController()
    try:
        fundo = _canvas_bg(canvas)
        item = canvas.create_text(x, y, text=str(text), fill=color, font=("Segoe UI", 12, "bold"))
        passos = 12
        atraso = 40

        def passo_atual(i: int) -> None:
            try:
                fator = i / passos
                canvas.coords(item, x, y - 36 * fator)
                canvas.itemconfigure(item, fill=_lerp_color(color, fundo, fator))
                if i >= passos:
                    canvas.delete(item)
                    return
            except tk.TclError:
                return
            controle.schedule(canvas, atraso, lambda: passo_atual(i + 1))

        passo_atual(0)
    except tk.TclError:
        return


def flash(canvas, item_ids, color="#ffffff", duration_ms=180, controller=None) -> None:
    controle = controller or AnimationController()
    try:
        itens = [int(item) for item in item_ids]
        originais = {item: str(canvas.itemcget(item, "fill")) for item in itens}
        passos = 6
        atraso = max(1, int(duration_ms) // passos)

        def passo_atual(i: int) -> None:
            try:
                for item in itens:
                    canvas.itemconfigure(item, fill=color if i % 2 == 0 else originais[item])
                if i >= passos:
                    for item in itens:
                        canvas.itemconfigure(item, fill=originais[item])
                    return
            except tk.TclError:
                return
            controle.schedule(canvas, atraso, lambda: passo_atual(i + 1))

        passo_atual(0)
    except tk.TclError:
        return


def shake(widget, amplitude=6, duration_ms=240, controller=None) -> None:
    controle = controller or AnimationController()
    try:
        lugar = widget.place_info()
    except tk.TclError:
        return
    try:
        embalado = widget.pack_info()
    except tk.TclError:
        embalado = {}
    try:
        gradeado = widget.grid_info()
    except tk.TclError:
        gradeado = {}
    try:
        if lugar:
            base_x = float(lugar.get("x") or 0)
            base_y = float(lugar.get("y") or 0)
        else:
            base_x = float(widget.winfo_x())
            base_y = float(widget.winfo_y())
            widget.place(x=base_x, y=base_y)
        passos = 8
        atraso = max(1, int(duration_ms) // passos)

        def passo_atual(i: int) -> None:
            try:
                if i < passos:
                    fator = 1 - i / passos
                    dx = int(round(amplitude * fator * (1 if i % 2 == 0 else -1)))
                    dy = int(round(amplitude * 0.4 * fator * (1 if i % 3 == 0 else -1)))
                else:
                    dx = 0
                    dy = 0
                widget.place(x=base_x + dx, y=base_y + dy)
                if i >= passos:
                    if lugar:
                        widget.place(x=base_x, y=base_y)
                    else:
                        widget.place_forget()
                        if embalado:
                            _restaurar_pack(widget, embalado)
                        elif gradeado:
                            _restaurar_grid(widget, gradeado)
                    return
            except tk.TclError:
                return
            controle.schedule(widget, atraso, lambda: passo_atual(i + 1))

        passo_atual(0)
    except tk.TclError:
        return


def projectile(canvas, start, end, color="#60a5fa", duration_ms=260, controller=None) -> None:
    controle = controller or AnimationController()
    try:
        sx, sy = float(start[0]), float(start[1])
        ex, ey = float(end[0]), float(end[1])
        fundo = _canvas_bg(canvas)
        grupo = f"_projétil_{id(canvas)}_{int(sx)}_{int(sy)}"
        canvas.create_oval(sx - 7, sy - 7, sx + 7, sy + 7, fill=color, outline="", tags=grupo)
        canvas.create_polygon(_star_points(sx, sy, 5, 2), fill="#ffffff", outline="", tags=grupo)
        passos = max(1, min(20, int(duration_ms) // 20))
        atraso = max(1, int(duration_ms) // passos)
        dx = (ex - sx) / passos
        dy = (ey - sy) / passos

        def passo_atual(i: int) -> None:
            try:
                if i:
                    canvas.move(grupo, dx, dy)
                if i >= passos:
                    canvas.delete(grupo)
                    return
                canvas.itemconfigure(grupo, fill=_lerp_color(color, fundo, i / passos * 0.5))
            except tk.TclError:
                return
            controle.schedule(canvas, atraso, lambda: passo_atual(i + 1))

        passo_atual(0)
    except tk.TclError:
        return


def turn_banner(canvas, text, controller=None) -> None:
    controle = controller or AnimationController()
    try:
        largura = max(400, int(canvas.winfo_width()))
        altura = max(180, int(canvas.winfo_height()))
        fundo = _canvas_bg(canvas)
        cx, cy = largura / 2, altura / 2
        faixa = canvas.create_rectangle(cx - largura * 0.32, cy - 28, cx + largura * 0.32, cy + 28, fill="#111827", outline="#fbbf24", width=2)
        titulo = canvas.create_text(cx, cy, text=str(text), fill="#fbbf24", font=("Segoe UI", 20, "bold"))
        passos = 12
        atraso = 55

        def passo_atual(i: int) -> None:
            try:
                fator = max(0.0, (i - 4) / (passos - 4))
                cor = _lerp_color("#fbbf24", fundo, fator)
                canvas.itemconfigure(titulo, fill=cor)
                canvas.itemconfigure(faixa, outline=cor)
                if i >= passos:
                    canvas.delete(titulo)
                    canvas.delete(faixa)
                    return
            except tk.TclError:
                return
            controle.schedule(canvas, atraso, lambda: passo_atual(i + 1))

        passo_atual(0)
    except tk.TclError:
        return


def particles(canvas, x, y, color="#fbbf24", count=12, controller=None) -> None:
    controle = controller or AnimationController()
    try:
        fundo = _canvas_bg(canvas)
        total = max(0, int(count))
        for indice in range(total):
            angulo = 2 * math.pi * indice / max(1, total) + random.uniform(-0.25, 0.25)
            velocidade = random.uniform(28, 62)
            dx = math.cos(angulo) * velocidade / 8
            dy = math.sin(angulo) * velocidade / 8
            raio = random.uniform(2.0, 4.0)
            try:
                item = canvas.create_oval(x - raio, y - raio, x + raio, y + raio, fill=color, outline="")
            except tk.TclError:
                continue

            def passo_atual(i: int, particula=item, passo_x=dx, passo_y=dy) -> None:
                try:
                    if i:
                        canvas.move(particula, passo_x, passo_y + i * 0.6)
                    if i >= 8:
                        canvas.delete(particula)
                        return
                    canvas.itemconfigure(particula, fill=_lerp_color(color, fundo, i / 8))
                except tk.TclError:
                    return
                controle.schedule(canvas, 35, lambda: passo_atual(i + 1))

            passo_atual(0)
    except tk.TclError:
        return
