export const count = 8;
export function equalShares() {
  return Array<number>(count).fill(100 / count);
}

export function redistribute(start: number[], index: number, requested: number) {
  // Webster's method. Award half-percent units in a fixed order based on
  // the drag's starting weights. A smaller pool only removes units from the
  // end of that order, so raising a slider can never raise another slider.
  const value = Math.min(200, Math.max(0, Math.round(requested * 2)));
  const weights = start.some((v, i) => i !== index && v > 0) ? start : equalShares();
  const units = start.map(() => 0);
  units[index] = value;
  for (let remaining = 200 - value; remaining > 0; remaining--) {
    let best = index === 0 ? 1 : 0;
    for (let i = 0; i < start.length; i++) {
      if (i !== index && weights[i]! * (units[best]! + 0.5) > weights[best]! * (units[i]! + 0.5)) best = i;
    }
    units[best]!++;
  }
  return units.map((n) => n / 2);
}

// Largest remainders make every displayed split add up to exactly 100%.
export function percentages(shares: number[], unitsPerPercent = 2) {
  const units = shares.map((value) => value * unitsPerPercent);
  const values = units.map((value) => Math.floor(value + 1e-9));
  const remaining = 100 * unitsPerPercent - values.reduce((a, b) => a + b, 0);
  const order = units
    .map((value, i) => ({ i, remainder: value - values[i]! }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { i } of order.slice(0, remaining)) values[i]!++;
  return values.map((value) => value / unitsPerPercent);
}

// At 1/8 of the budget a tower has two satellites. More than 37.5% of the
// budget boosts the existing six defenses with diminishing returns.
export function strength(percent: number) {
  const units = percent * 0.16;
  return units <= 6 ? units : 6 + (units - 6) * 0.35;
}
export function tier(percent: number) {
  return percent === 0 ? 0 : Math.max(1, Math.min(6, Math.round(strength(percent))));
}
