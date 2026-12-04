/**
 * Latest point date for a watch-list "as of" caption. Treasury borrowing
 * quarters marked estimate are forward projections and must not push the
 * caption date past the latest actual reading.
 *
 * Points are oldest first. Callers pass dated feed points with an optional
 * status field (estimate | actual, or other labels on auction rows).
 */
export function latestSettledDate(points) {
  const valid = (points ?? []).filter((p) => typeof p?.date === 'string');
  if (!valid.length) return '';
  const settled = valid.filter((p) => p.status !== 'estimate');
  const pool = settled.length ? settled : valid;
  return pool[pool.length - 1].date;
}