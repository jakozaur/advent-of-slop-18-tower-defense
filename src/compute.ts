export const count = 9;
// Slider positions use a shifted log scale so zero is reachable. The game,
// budget bar and keyboard increments always use actual percentage points.
const offset = 5;
const logRange = Math.log1p(100 / offset);
export function sliderPosition(share: number) {
  return Math.round((10000 * Math.log1p(share / offset)) / logRange) / 100;
}

export function shareAtPosition(position: number) {
  const fraction = Math.min(100, Math.max(0, position)) / 100;
  return Math.round(10 * offset * Math.expm1(fraction * logRange)) / 10;
}

export function equalShares() {
  return percentages(Array<number>(count).fill(100 / count));
}

export function redistribute(start: number[], index: number, requested: number) {
  // Webster's method. Award tenths of a percent units in a fixed order based on
  // the drag's starting weights. A smaller pool only removes units from the
  // end of that order, so raising a slider can never raise another slider.
  const value = Math.min(1000, Math.max(0, Math.round(requested * 10)));
  const weights = start.some((v, i) => i !== index && v > 0) ? start : start.map(() => 1);
  const units = start.map(() => 0);
  units[index] = value;
  for (let remaining = 1000 - value; remaining > 0; remaining--) {
    let best = index === 0 ? 1 : 0;
    for (let i = 0; i < start.length; i++) {
      if (i !== index && weights[i]! * (units[best]! + 0.5) > weights[best]! * (units[i]! + 0.5)) best = i;
    }
    units[best]!++;
  }
  return units.map((n) => n / 10);
}

// Largest remainders make every displayed split add up to exactly 100%.
export function percentages(shares: number[], unitsPerPercent = 10) {
  const units = shares.map((value) => value * unitsPerPercent);
  const values = units.map((value) => Math.floor(value + 1e-9));
  const remaining = 100 * unitsPerPercent - values.reduce((a, b) => a + b, 0);
  const order = units
    .map((value, i) => ({ i, remainder: value - values[i]! }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { i } of order.slice(0, remaining)) values[i]!++;
  return values.map((value) => value / unitsPerPercent);
}
