/** Polish plural (Ciepły terminal content rule): 1 → one, 2–4 (not 12–14) → few, else many. */
export function pl(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const t = n % 10;
  const h = n % 100;
  return t >= 2 && t <= 4 && (h < 12 || h > 14) ? few : many;
}
