export const NODE_COMBAT = "combate";
export const NODE_ELITE = "elite";
export const NODE_EVENT = "evento";
export const NODE_REST = "descanso";
export const NODE_SHOP = "loja";
export const NODE_TREASURE = "tesouro";
export const NODE_BOSS = "chefe";

export const SYMBOLS = {
  [NODE_COMBAT]: "C",
  [NODE_ELITE]: "E",
  [NODE_EVENT]: "?",
  [NODE_REST]: "D",
  [NODE_SHOP]: "$",
  [NODE_TREASURE]: "T",
  [NODE_BOSS]: "B",
};

export const NAMES = {
  [NODE_COMBAT]: "Combate",
  [NODE_ELITE]: "Elite",
  [NODE_EVENT]: "Evento",
  [NODE_REST]: "Descanso",
  [NODE_SHOP]: "Loja",
  [NODE_TREASURE]: "Tesouro",
  [NODE_BOSS]: "Chefe",
};

export function generateActMap(act, rng, rows = 9, width = 4) {
  const layers = [];
  for (let row = 0; row < rows - 1; row += 1) {
    const count = rng.int(2, width);
    const layer = [];
    for (let col = 0; col < count; col += 1) {
      layer.push({
        kind: pickNodeKind(act, row, rows - 1, rng, layer),
        row,
        col,
        next_indices: [],
        done: false,
      });
    }
    layers.push(layer);
  }
  layers.push([{ kind: NODE_BOSS, row: rows - 1, col: 0, next_indices: [], done: false }]);

  for (let row = 0; row < layers.length - 1; row += 1) {
    const current = layers[row];
    const next = layers[row + 1];
    for (let index = 0; index < current.length; index += 1) {
      const node = current[index];
      if (next.length === 1) {
        node.next_indices = [0];
      } else {
        const center = Math.round((index * (next.length - 1)) / Math.max(1, current.length - 1));
        const low = Math.max(0, center - 1);
        const high = Math.min(next.length - 1, center + 1);
        const count = rng.random() < 0.5 ? 1 : 2;
        const possible = [];
        for (let value = low; value <= high; value += 1) possible.push(value);
        rng.shuffle(possible);
        node.next_indices = possible.slice(0, Math.min(count, possible.length)).sort((a, b) => a - b);
      }
    }
    for (let index = 0; index < next.length; index += 1) {
      const hasIncoming = current.some((node) => node.next_indices.includes(index));
      if (!hasIncoming) {
        const source = current.length === 1
          ? 0
          : Math.round((index * (current.length - 1)) / Math.max(1, next.length - 1));
        if (!current[source].next_indices.includes(index)) {
          current[source].next_indices.push(index);
          current[source].next_indices.sort((a, b) => a - b);
        }
      }
    }
  }
  return layers;
}

export function pickNodeKind(act, row, lastNormalRow, rng, existing) {
  if (row === 0) return NODE_COMBAT;
  if (row === lastNormalRow - 1) {
    return rng.choice([NODE_REST, NODE_SHOP, NODE_EVENT, NODE_TREASURE, NODE_REST]);
  }
  if (row === lastNormalRow - 2) {
    return rng.choice([NODE_COMBAT, NODE_ELITE, NODE_COMBAT, NODE_EVENT]);
  }
  const weights = [
    [NODE_COMBAT, 0.45],
    [NODE_EVENT, 0.22],
    [NODE_ELITE, 0.12 + act * 0.03],
    [NODE_REST, 0.11],
    [NODE_SHOP, 0.1],
    [NODE_TREASURE, 0.06],
  ];
  const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
  const roll = rng.random() * total;
  let accumulated = 0;
  let chosen = NODE_COMBAT;
  for (const [kind, weight] of weights) {
    accumulated += weight;
    if (roll <= accumulated) {
      chosen = kind;
      break;
    }
  }
  if (chosen === NODE_ELITE && row < 2) chosen = NODE_COMBAT;
  return chosen;
}

export function describeNode(node) {
  return `${NAMES[node.kind] || node.kind} [${SYMBOLS[node.kind] || "?"}]`;
}

export function reachableColumns(state) {
  if (state.current_col === null || state.current_col === undefined) {
    return state.layers[state.current_row].map((_, index) => index);
  }
  if (state.current_row <= 0) {
    return state.layers[state.current_row].map((_, index) => index);
  }
  const previous = state.layers[state.current_row - 1][state.current_col];
  return previous ? previous.next_indices : [];
}
