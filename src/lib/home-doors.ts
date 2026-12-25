/**
 * The one live number under each HOME door, read at build time from the same
 * feeds as the pages behind the doors. Never type a number into index.astro.
 *
 * `crossed` is true only when a reading is at or past its line. It is the only
 * thing that turns a HOME number orange, and the caption always says it in words.
 */
import { compareRows } from './model-compare';
import { TEN_YEAR_LINE } from './briefs';
import { dateLabel, feedPoints, rowWindows } from './risk-watch';

/** Drawing box for the small pictures. They stretch to the column width. */
export const W = 300;
export const H = 48;

const money = (n: number) => `$${n.toFixed(2)}`;
const at = (n: number) => Number(n.toFixed(2));

/** Economics: the 10-year Treasury yield against the 5% line. */
export function economicsDoor() {
  const points = feedPoints({ feed: 'public/macro-history.json', key: 'y10' });
  const last = points[points.length - 1];
  if (!last) throw new Error('HOME: no y10 points in public/macro-history.json');
  const values = points.map((p) => p.y10 as number);
  const value = last.y10 as number;
  const min = Math.min(...values, TEN_YEAR_LINE);
  const max = Math.max(...values, TEN_YEAR_LINE);
  const y = (v: number) => at(H - 3 - ((v - min) / (max - min || 1)) * (H - 6));
  const step = W / Math.max(values.length - 1, 1);
  const side = value > TEN_YEAR_LINE ? 'above' : value < TEN_YEAR_LINE ? 'below' : 'at';
  return {
    value: `${value.toFixed(2)}%`,
    caption: `10-year Treasury yield, ${side} the ${TEN_YEAR_LINE}% line`,
    note: `Close on ${dateLabel(last.date)}`,
    crossed: value >= TEN_YEAR_LINE,
    path: values.map((v, i) => `${i ? 'L' : 'M'}${at(i * step)} ${y(v)}`).join(''),
    lineY: y(TEN_YEAR_LINE),
  };
}

/** Risk: how far oil is from $100. The bar runs from the 52-week low to the line. */
export function riskDoor() {
  const { last, key, year, riskLine } = rowWindows('wti');
  if (riskLine === null) throw new Error('HOME: wti row needs a risk line');
  const value = last[key] as number;
  const low = Math.min(...year.map((p) => p[key] as number));
  const share = riskLine > low ? (value - low) / (riskLine - low) : 1;
  const crossed = value >= riskLine;
  return {
    value: money(Math.abs(riskLine - value)),
    caption: `${crossed ? 'Oil is this far above' : 'Oil is this far below'} $${riskLine} a barrel`,
    note: `Closed at ${money(value)} on ${dateLabel(last.date)}`,
    crossed,
    x: at(Math.min(Math.max(share, 0), 1) * W),
  };
}

/** A.I.: the top score in the compare table, with a tick for every scored model. */
export function aiDoor() {
  const rows = compareRows();
  const scored = rows.filter((r) => r.score !== undefined);
  /* A new index version clears every score until the next refresh. */
  if (scored.length === 0) {
    return { value: String(rows.length), caption: 'Current models, side by side', note: '', ticks: [] };
  }
  const scores = scored.map((r) => r.score!);
  const top = Math.max(...scores);
  const low = Math.min(...scores);
  const leaders = scored.filter((r) => r.score === top);
  const name = leaders.length === 1 ? `${leaders[0].name} has` : `${leaders.length} models share`;
  return {
    value: String(top),
    caption: `${name} the top score`,
    note: 'Artificial Analysis Index',
    ticks: [...new Set(scores)].map((s) => ({ x: at(2 + ((s - low) / (top - low || 1)) * (W - 4)), top: s === top })),
  };
}
