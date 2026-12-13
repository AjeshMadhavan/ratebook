export const OTHER = "/custom";
export const standard = ["kg", "L", "g", "mL", "piece", "packet", "bag", "box"];
export const sampleUnits = standard.map((code) => ({ code, selling_allowed: !["piece", "bag", "box"].includes(code) }));
export const unitLabel = (code, t) => (["piece", "packet", "bag", "box"].includes(code) ? t(code) : code);
export function unitOptions(units, bulk = false) {
  const codes = units.filter((u) => bulk || u.selling_allowed).map((u) => u.code);
  return [...standard.filter((c) => codes.includes(c)), ...codes.filter((c) => !standard.includes(c)).sort()];
}
export function includeUnits(units, latest) {
  if (!latest) return units;
  const options = new Map(units.map((u) => [u.code, u]));
  if (latest.bulkUnit && !options.has(latest.bulkUnit))
    options.set(latest.bulkUnit, { code: latest.bulkUnit, selling_allowed: false });
  options.set(latest.unit, { code: latest.unit, selling_allowed: true });
  return [...options.values()];
}
