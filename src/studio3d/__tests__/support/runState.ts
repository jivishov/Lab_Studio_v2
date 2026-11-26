/**
 * What a played run left, read the same way by the 3D experiment tests (S20, 2026-11-26: each of these was copied
 * into the tests that used it).
 */

type Calculated = { calculations: Array<{ id: string; value?: unknown; passed?: unknown }> };

/** Each calculation as [id, value, passed]. */
export const results = (state: Calculated) => state.calculations.map((entry) => [entry.id, entry.value, entry.passed]);

/** Each calculation as [id, value, passed], the value to six significant figures. */
export const roundedResults = (state: Calculated) =>
  state.calculations.map((entry) => [entry.id, Number((entry.value as number).toPrecision(6)), entry.passed]);

/** Each measurement as [id, value]. */
export const readings = (state: { measurements: Array<{ id: string; value?: unknown }> }) =>
  state.measurements.map((entry) => [entry.id, entry.value]);

/** The volume left in each of `ids`, in mL to two decimals. */
export const leftIn = (
  state: { equipmentInstances: Array<{ id: string; contents: { volumeMl?: number } }> },
  ids: readonly string[],
) => Object.fromEntries(ids.map((id) => {
  const volume = state.equipmentInstances.find((item) => item.id === id)!.contents.volumeMl ?? 0;
  return [id, Math.round(volume * 100) / 100];
}));
