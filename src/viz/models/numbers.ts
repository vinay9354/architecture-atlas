/** Helpers that turn whatever a reader typed into a number the models can use. */

export function clampNumber(value: unknown, lo: number, hi: number, fallback: number): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
}

export function clampInt(value: unknown, lo: number, hi: number, fallback: number): number {
  return Math.round(clampNumber(value, lo, hi, fallback));
}

export function bool(value: unknown, fallback: boolean): boolean {
  if (value === undefined || value === null) return fallback;
  return !(value === 'false' || value === '0' || value === 0) && Boolean(value);
}

export const copy = <T>(value: T): T => structuredClone(value);

/** An object whose fields may hold anything, such as settings that a reader edited. */
export type Loose = Record<string, unknown>;

export const loose = (value: unknown): Loose => (value && typeof value === 'object' ? (value as Loose) : {});
