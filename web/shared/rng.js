export class RNG {
  constructor(seed = Date.now()) {
    const normalized = Number.isFinite(Number(seed)) ? Number(seed) : Date.now();
    this.seed = normalized >>> 0;
    this.state = (this.seed || 0x9e3779b9) >>> 0;
    this.calls = 0;
  }

  random() {
    this.calls += 1;
    let value = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }

  int(min, max) {
    const low = Math.ceil(min);
    const high = Math.floor(max);
    return Math.floor(this.random() * (high - low + 1)) + low;
  }

  uniform(min, max) {
    return min + this.random() * (max - min);
  }

  choice(items) {
    if (!items || items.length === 0) return undefined;
    return items[this.int(0, items.length - 1)];
  }

  sample(items, count) {
    const copy = [...items];
    this.shuffle(copy);
    return copy.slice(0, Math.max(0, Math.min(count, copy.length)));
  }

  shuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const other = this.int(0, index);
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  }

  choices(items, weights, count = 1) {
    const total = weights.reduce((sum, weight) => sum + Math.max(0, Number(weight) || 0), 0);
    const result = [];
    for (let pick = 0; pick < count; pick += 1) {
      if (!items.length || total <= 0) break;
      let roll = this.random() * total;
      let chosen = items[items.length - 1];
      for (let index = 0; index < items.length; index += 1) {
        roll -= Math.max(0, Number(weights[index]) || 0);
        if (roll <= 0) {
          chosen = items[index];
          break;
        }
      }
      result.push(chosen);
    }
    return result;
  }

  getState() {
    return { seed: this.seed, state: this.state, calls: this.calls };
  }

  setState(value) {
    if (!value) return;
    if (typeof value === "number") {
      this.state = value >>> 0;
      return;
    }
    this.seed = Number(value.seed ?? this.seed) >>> 0;
    this.state = Number(value.state ?? this.state) >>> 0;
    this.calls = Number(value.calls ?? 0);
  }

  static fromState(value) {
    const rng = new RNG(value?.seed ?? 1);
    rng.setState(value);
    return rng;
  }
}

export function randomSeed() {
  return Math.floor(Math.random() * 1000000000);
}
