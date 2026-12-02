from __future__ import annotations

import random
from dataclasses import dataclass, field
from typing import List, Optional

from ui import terminal as ui


NODE_COMBAT = "combate"
NODE_ELITE = "elite"
NODE_EVENT = "evento"
NODE_REST = "descanso"
NODE_SHOP = "loja"
NODE_TREASURE = "tesouro"
NODE_BOSS = "chefe"


SYMBOLS = {
    NODE_COMBAT: "C",
    NODE_ELITE: "E",
    NODE_EVENT: "?",
    NODE_REST: "D",
    NODE_SHOP: "$",
    NODE_TREASURE: "T",
    NODE_BOSS: "B",
}

NAMES = {
    NODE_COMBAT: "Combate",
    NODE_ELITE: "Elite",
    NODE_EVENT: "Evento",
    NODE_REST: "Descanso",
    NODE_SHOP: "Loja",
    NODE_TREASURE: "Tesouro",
    NODE_BOSS: "Chefe",
}


@dataclass
class Node:
    kind: str
    row: int
    col: int
    next_indices: List[int] = field(default_factory=list)
    done: bool = False


def generate_act_map(act: int, rng: random.Random, rows: int = 9, width: int = 4) -> List[List[Node]]:
    """Generate a simple layered map. Each row is a list of nodes; next_indices refer to nodes in next row."""
    layers: List[List[Node]] = []
    # row 0..rows-2 normal, rows-1 boss (single)
    for r in range(rows - 1):
        count = rng.randint(2, width)
        layer: List[Node] = []
        for c in range(count):
            kind = pick_node_kind(act, r, rows - 1, rng, layer)
            layer.append(Node(kind=kind, row=r, col=c))
        layers.append(layer)

    # boss layer
    layers.append([Node(kind=NODE_BOSS, row=rows - 1, col=0)])

    # connect layers: ensure each node has at least one forward, and each next has at least one back
    for r in range(len(layers) - 1):
        cur = layers[r]
        nxt = layers[r + 1]
        # assign each current to at least one next
        for i, node in enumerate(cur):
            # map position roughly
            if len(nxt) == 1:
                targets = [0]
            else:
                center = int(round(i * (len(nxt) - 1) / max(1, len(cur) - 1)))
                lo = max(0, center - 1)
                hi = min(len(nxt) - 1, center + 1)
                tcount = 1 if rng.random() < 0.5 else 2
                possible = list(range(lo, hi + 1))
                rng.shuffle(possible)
                targets = sorted(possible[: min(tcount, len(possible))])
            node.next_indices = targets
        # ensure every next node has an incoming edge
        for j in range(len(nxt)):
            has_in = any(j in node.next_indices for node in cur)
            if not has_in:
                # connect closest current
                if len(cur) == 1:
                    src = 0
                else:
                    src = int(round(j * (len(cur) - 1) / max(1, len(nxt) - 1)))
                if j not in cur[src].next_indices:
                    cur[src].next_indices.append(j)
                    cur[src].next_indices.sort()
    return layers


def pick_node_kind(act: int, row: int, last_normal_row: int, rng: random.Random, existing: List[Node]) -> str:
    # first row always combat
    if row == 0:
        return NODE_COMBAT
    # rest before boss sometimes
    if row == last_normal_row - 1:
        return rng.choice([NODE_REST, NODE_SHOP, NODE_EVENT, NODE_TREASURE, NODE_REST])
    if row == last_normal_row - 2:
        return rng.choice([NODE_COMBAT, NODE_ELITE, NODE_COMBAT, NODE_EVENT])
    # weighted
    roll = rng.random()
    # avoid too many elites/shops adjacent duplicates loosely
    kinds_in_row = [n.kind for n in existing]
    weights = [
        (NODE_COMBAT, 0.45),
        (NODE_EVENT, 0.22),
        (NODE_ELITE, 0.12 + act * 0.03),
        (NODE_REST, 0.11),
        (NODE_SHOP, 0.10),
        (NODE_TREASURE, 0.06),
    ]
    # normalize
    total = sum(w for _, w in weights)
    x = roll * total
    acc = 0.0
    chosen = NODE_COMBAT
    for k, w in weights:
        acc += w
        if x <= acc:
            chosen = k
            break
    # soften: limit elites early
    if chosen == NODE_ELITE and row < 2:
        chosen = NODE_COMBAT
    return chosen


def describe_node(node: Node) -> str:
    return f"{NAMES.get(node.kind, node.kind)} [{SYMBOLS.get(node.kind,'?')}]"


def render_map(layers: List[List[Node]], current_row: int, current_col: Optional[int], reachable: List[int]) -> None:
    ui.print_header("MAPA DO ATO")
    for r, layer in enumerate(layers):
        prefix = "->" if r == current_row else "  "
        parts = []
        for i, node in enumerate(layer):
            sym = SYMBOLS.get(node.kind, "?")
            label = f"{i+1}:{sym}"
            if node.done:
                label += "x"
            if r == current_row and current_col is not None and i == current_col:
                label = f"({label})"
            elif r == current_row and current_col is None and i in reachable:
                label = f"<{label}>"
            parts.append(label)
        status = ""
        if r < current_row:
            status = " (concluído)"
        elif r == current_row:
            status = " (atual)"
        print(f"{prefix} Andar {r+1}{status}:  " + "   ".join(parts))
    print(ui.line("-"))
    print("Legenda: C=Combate, E=Elite, ?=Evento, D=Descanso, $=Loja, T=Tesouro, B=Chefe, x=feito")
    print("Nós em < > são escolhas disponíveis.")
