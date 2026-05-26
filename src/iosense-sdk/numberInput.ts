export function sanitizeNonNegativeNumber(raw: string): number | null {
  const cleaned = raw
    .replace(/[^\d.]/g, '')
    .replace(/(\..*)\./g, '$1');
  if (cleaned === '' || cleaned === '.') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}
