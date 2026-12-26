/**
 * Numbers and drawings for HOME and the tops of /economics/, /risk/, and /ai/.
 * Everything is read at build time from the public/*.json feeds, so a data push
 * moves these pages by itself. Never type a number, or a claim that depends on
 * one, into those pages. Sentences here must stay true whatever the feeds say.
 */
import { aiImpact } from './ai-impact';
import { compareRows, type CompareRow } from './model-compare';
import { TEN_YEAR_LINE } from './briefs';
import { dateLabel, feedPoints, rowWindows } from './risk-watch';

const DAY = 86_400_000;
const WEEKS = 52;
/** Drawing box. Every plot stretches to its column. X is the share of the width the data uses. */
export const PLOT_W = 1000;
export const PLOT_H = 260;
export const X = 0.97;

type Dated = { date: string; value: number };
const ms = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const r1 = (n: number) => Number(n.toFixed(1));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

/** Last value on or before a date. */
function at(points: Dated[], date: string): number {
  let found = points[0].value;
  for (const p of points) {
    if (p.date > date) break;
    found = p.value;
  }
  return found;
}

export function line(values: number[], y: (v: number) => number, width = PLOT_W * X): string {
  const step = width / Math.max(values.length - 1, 1);
  return values.map((v, i) => `${i ? 'L' : 'M'}${r1(i * step)} ${r1(y(v))}`).join('');
}

function yields(key: 'y2' | 'y10' | 'y30'): Dated[] {
  return feedPoints({ feed: 'public/economics-rail.json', series: 'yields', key }).map((p) => ({ date: p.date, value: p[key] as number }));
}

function building(): Dated[] {
  return feedPoints({ feed: 'public/ai-contagion.json', series: 'datacenter', key: 'value' }).map((p) => ({ date: p.date, value: p.value as number }));
}

/** One year, by week, shared by the three bands on HOME. */
export function timeline() {
  const ten = yields('y10');
  const { shared, bear, correction } = aiImpact();
  const end = [ten[ten.length - 1].date, shared[shared.length - 1].date].sort()[0];
  const start = ms(end) - WEEKS * 7 * DAY;
  const weeks = Array.from({ length: WEEKS + 1 }, (_, i) => iso(start + i * 7 * DAY));

  const tenW = weeks.map((d) => at(ten, d));
  const chipsPts = shared.map((p) => ({ date: p.date, value: p.chips }));
  const spxPts = shared.map((p) => ({ date: p.date, value: p.market }));
  const chips = weeks.map((d) => r1(at(chipsPts, d)));
  const spx = weeks.map((d) => r1(at(spxPts, d)));

  const lo = Math.min(...tenW, TEN_YEAR_LINE) - 0.2;
  const hi = Math.max(...tenW, TEN_YEAR_LINE) + 0.3;
  const tenY = (v: number) => ((hi - v) / (hi - lo)) * PLOT_H;
  const deep = Math.max(bear, ...chips.map((v) => -v), ...spx.map((v) => -v)) * 1.12;
  const dropY = (v: number) => 12 + (-v / deep) * (PLOT_H - 12);

  const months = building();
  const before = months.filter((m) => ms(m.date) <= start);
  const inYear = months.filter((m) => ms(m.date) > start && m.date <= end);
  const top = Math.max(...inYear.map((m) => m.value)) * 1.15;
  const span = WEEKS * 7 * DAY;
  const x = (t: number) => ((t - start) / span) * X * 100;
  const nextMonth = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 1);
  const bars = inYear.map((m) => ({
    left: x(ms(m.date)),
    width: x(Math.min(nextMonth(m.date), ms(end))) - x(ms(m.date)),
    height: (m.value / top) * 100,
  }));
  const last = bars[bars.length - 1];

  return {
    weeks: weeks.map(dateLabel),
    end,
    ten: tenW,
    chips,
    spx,
    /** Building month shown for each week: the newest month that had started. -1 is the month before the window. */
    month: weeks.map((d) => inYear.reduce((k, m, i) => (m.date <= d ? i : k), -1)),
    build: inYear.map((m) => ({ label: monthName(m.date), value: m.value })),
    buildBefore: before.length ? { label: monthName(before[before.length - 1].date), value: before[before.length - 1].value } : null,
    line: TEN_YEAR_LINE,
    bear,
    correction,
    tenPct: tenW.map((v) => r1((tenY(v) / PLOT_H) * 100)),
    chipPct: chips.map((v) => r1((dropY(v) / PLOT_H) * 100)),
    tenPath: line(tenW, tenY),
    chipPath: line(chips, dropY),
    spxPath: line(spx, dropY),
    tenLineY: r1(tenY(TEN_YEAR_LINE)),
    bearY: r1(dropY(-bear)),
    bars,
    gapLeft: last ? last.left + last.width : 0,
  };
}

/** /economics/: the 10-year yield at the end of each quarter, and the last time it was this high. */
export function tenYearHistory() {
  const ten = yields('y10');
  const latest = ten[ten.length - 1];
  const quarters: Dated[] = [];
  for (let i = 0; i < ten.length; i++) {
    const q = (d: string) => `${d.slice(0, 4)}-${Math.floor((Number(d.slice(5, 7)) - 1) / 3)}`;
    if (i === ten.length - 1 || q(ten[i].date) !== q(ten[i + 1].date)) quarters.push(ten[i]);
  }
  const values = quarters.map((q) => q.value);
  const hi = Math.max(...values) + 0.4;
  const y = (v: number) => ((hi - v) / hi) * 360;

  /* The newest close at least this high from more than two years ago. */
  const cutoff = iso(ms(latest.date) - 2 * 365 * DAY);
  const recent = ten.filter((p) => p.date > cutoff);
  const older = ten.filter((p) => p.date <= cutoff);
  const yearHigh = older.filter((p) => p.value >= latest.value).pop();
  const linePassed = older.filter((p) => p.value >= TEN_YEAR_LINE).pop();
  const firstBack = recent.find((p) => p.value >= TEN_YEAR_LINE);
  const headline = yearHigh
    ? `The last time ten-\u2060year money cost this much was ${yearHigh.date.slice(0, 4)}.`
    : `Ten-year money costs ${latest.value.toFixed(2)}%.`;
  const lead = `The 10-year Treasury yield, what the government pays to borrow for ten years, closed at ${latest.value.toFixed(2)}% on ${dateLabel(latest.date)}.${
    firstBack && linePassed ? ` It first got back to ${TEN_YEAR_LINE}% in ${monthName(firstBack.date)}, after staying below that since ${monthName(linePassed.date)}.` : ''
  }`;
  const path = line(values, y);
  return {
    headline,
    lead,
    latest,
    path,
    area: `${path}V360H0Z`,
    lineY: r1(y(TEN_YEAR_LINE)),
    line: TEN_YEAR_LINE,
    pct: values.map((v) => r1((y(v) / 360) * 100)),
    values,
    labels: quarters.map((q) => dateLabel(q.date)),
    from: quarters[0].date.slice(0, 4),
  };
}

/** /economics/: what it costs to borrow today. */
export function borrowingCosts() {
  const last = (key: 'y2' | 'y10' | 'y30') => {
    const p = yields(key).pop()!;
    return { value: `${p.value.toFixed(2)}%`, date: dateLabel(p.date) };
  };
  const m = feedPoints({ feed: 'public/debt-refi.json', series: 'mortgage30', key: 'rate' }).pop();
  return [
    ...(m ? [{ name: '30-year mortgage', value: `${(m.rate as number).toFixed(2)}%`, date: dateLabel(m.date) }] : []),
    { name: '30-year Treasury', ...last('y30') },
    { name: '10-year Treasury', ...last('y10') },
    { name: '2-year Treasury', ...last('y2') },
  ];
}

/** /economics/: jobs added or cut by month, and inflation against the Fed's target. */
export function jobsAndPrices() {
  const pay = feedPoints({ feed: 'public/jobs.json', series: 'payrolls', key: 'change' }).slice(-24);
  const un = feedPoints({ feed: 'public/jobs.json', series: 'unemployment', key: 'rate' });
  const claims = feedPoints({ feed: 'public/jobs.json', series: 'claims', key: 'claims' }).pop();
  const jobs = pay.map((p) => p.change as number);
  const last = jobs[jobs.length - 1];
  const people = (Math.abs(last) * 1000).toLocaleString('en-US');
  const month = monthName(pay[pay.length - 1].date).split(' ')[0];
  const up = Math.max(...jobs, 0);
  const down = Math.min(...jobs, 0);
  const range = up - down || 1;
  const zero = (up / range) * 100;
  const rate = un[un.length - 1].rate as number;
  const was = un[un.length - 2]?.rate as number;
  const move = rate < was ? `down from ${was.toFixed(1)}%` : rate > was ? `up from ${was.toFixed(1)}%` : 'the same as the month before';

  const pce = feedPoints({ feed: 'public/inflation.json', series: 'pce', key: 'yoy' }).slice(-25);
  const core = feedPoints({ feed: 'public/inflation.json', series: 'corePce', key: 'yoy' }).slice(-25);
  const target = 2;
  const all = [...pce, ...core].map((p) => p.yoy as number);
  const hi = Math.max(...all, target) + 0.3;
  const lo = Math.min(...all, target) - 0.3;
  const y = (v: number) => ((hi - v) / (hi - lo)) * 240;
  const now = pce[pce.length - 1].yoy as number;
  const coreNow = core[core.length - 1].yoy as number;
  const coreWas = core[core.length - 13]?.yoy as number | undefined;

  return {
    jobs: {
      title: last === 0 ? `Employers added no jobs in ${month}` : `Employers ${last < 0 ? 'cut' : 'added'} ${people} jobs in ${month}`,
      text: `${pay[pay.length - 1].status === 'preliminary' ? 'That is a first estimate. ' : ''}The unemployment rate was ${rate.toFixed(1)}%, ${move}.${
        claims ? ` New claims for benefits were ${(claims.claims as number).toLocaleString('en-US')} in the latest week.` : ''
      }`,
      zero,
      bars: jobs.map((v, i) => ({ left: (i / jobs.length) * 100, width: 100 / jobs.length, top: v >= 0 ? zero - (v / range) * 100 : zero, height: Math.max((Math.abs(v) / range) * 100, 0.8), cut: v < 0, last: i === jobs.length - 1 })),
      from: monthName(pay[0].date),
      to: monthName(pay[pay.length - 1].date),
    },
    prices: {
      title: `Inflation is ${now.toFixed(1)}%, and the Fed wants ${target}%`,
      text: `Without food and energy it is ${coreNow.toFixed(1)}%${coreWas === undefined ? '' : coreNow === coreWas ? ', the same as a year ago' : `, ${coreNow > coreWas ? 'up' : 'down'} from ${coreWas.toFixed(1)}% a year ago`}. Both use the PCE price index, the one the Fed's target is set on.`,
      pce: line(pce.map((p) => p.yoy as number), y, PLOT_W),
      core: line(core.map((p) => p.yoy as number), y, PLOT_W),
      targetY: r1(y(target)),
      now: now.toFixed(1),
      coreNow: coreNow.toFixed(1),
      from: monthName(pce[0].date),
      to: monthName(pce[pce.length - 1].date),
    },
  };
}

/** /risk/: the build, chips, market chain, drawn on one scale. */
export function chain() {
  const now = aiImpact();
  const deep = Math.max(now.bear, ...now.shared.flatMap((p) => [-p.chips, -p.market])) * 1.12;
  const y = (v: number) => 10 + (-v / deep) * 210;
  const pick = <T,>(a: T[]) => a.filter((_, i) => i % 5 === (a.length - 1) % 5);
  const months = building().slice(-24);
  const top = Math.max(...months.map((m) => m.value));
  return {
    ...now,
    headline: `Chip stocks are ${now.chips.state}. AI building is ${now.sentence.match(/^Data-center building is ([^,]+),/)?.[1] ?? 'the first link to watch'}.`,
    chipPath: line(pick(now.shared.map((p) => p.chips)), y, PLOT_W),
    marketPath: line(pick(now.shared.map((p) => p.market)), y, PLOT_W),
    bearY: r1(y(-now.bear)),
    months: months.map((m) => (m.value / top) * 100),
    monthsFrom: monthName(months[0].date),
  };
}

export interface Gauge {
  name: string;
  line: string;
  value: string;
  gap: string;
  past: boolean;
  now: number;
  at: number;
}

/** /risk/: five numbers against the line that would change their story. Worse is always to the right. */
export function gauges(): Gauge[] {
  const now = aiImpact();
  const scale = (lo: number, hi: number) => (v: number) => r1(((v - lo) / (hi - lo || 1)) * 94);
  const make = (name: string, lineText: string, value: string, v: number, limit: number, lo: number, hi: number, gap: (n: number) => string): Gauge => {
    const pos = scale(Math.min(lo, v), Math.max(hi, limit, v));
    const past = v >= limit;
    const d = Math.abs(v - limit);
    return { name, line: lineText, value, past, now: pos(v), at: pos(limit), gap: d < 0.005 ? 'At the line' : `${gap(d)} ${past ? 'past' : 'short of'} the line` };
  };
  const drop = (n: number) => `${n < 0.05 ? '' : '\u2212'}${n.toFixed(1)}%`;
  const points = (n: number) => `${n.toFixed(1)} points`;
  const rate = (n: number) => `${n.toFixed(2)} points`;
  const year = (key: 'y10') => {
    const all = yields(key);
    const from = iso(ms(all[all.length - 1].date) - 364 * DAY);
    return all.filter((p) => p.date >= from).map((p) => p.value);
  };
  const ten = year('y10');
  const fromRow = (id: string) => {
    const w = rowWindows(id);
    const vals = w.year.map((p) => p[w.key] as number);
    return { v: w.last[w.key] as number, limit: w.riskLine!, lo: Math.min(...vals), hi: Math.max(...vals) };
  };
  const thirty = fromRow('thirty-year');
  const oil = fromRow('wti');
  return [
    make('Chip stocks', `Line: ${now.bear}% below the peak`, drop(now.chips.below), now.chips.below, now.bear, 0, now.chips.worst.below, points),
    make('S&P 500', `Line: ${now.correction}% below the peak`, drop(now.market.below), now.market.below, now.correction, 0, now.market.worst.below, points),
    make('10-year Treasury yield', `Line: ${TEN_YEAR_LINE}%`, `${ten[ten.length - 1].toFixed(2)}%`, ten[ten.length - 1], TEN_YEAR_LINE, Math.min(...ten), Math.max(...ten), rate),
    make('30-year Treasury yield', `Line: ${thirty.limit}%`, `${thirty.v.toFixed(2)}%`, thirty.v, thirty.limit, thirty.lo, thirty.hi, rate),
    make('Oil, WTI crude', `Line: $${oil.limit} a barrel`, `$${oil.v.toFixed(2)}`, oil.v, oil.limit, oil.lo, oil.hi, (n) => `$${n.toFixed(2)}`),
  ].sort((a, b) => Number(b.past) - Number(a.past));
}

const COUNT = ['None', 'One', 'Two', 'Three', 'Four', 'Five'];
export const pastTitle = (list: Gauge[]) => {
  const n = list.filter((g) => g.past).length;
  return `${COUNT[n]} of ${COUNT[list.length].toLowerCase()} numbers ${n === 1 ? 'is' : 'are'} past ${n === 1 ? 'its' : 'their'} line`;
};

/** /ai/: flagship score against price, with the line of best score at each price. */
export function priceMap() {
  const rows = compareRows().filter((r): r is CompareRow & { score: number; priceOut: string } => r.flagship && r.score !== undefined && Boolean(r.priceOut));
  const price = (r: { priceOut: string }) => Number(r.priceOut.slice(1));
  if (rows.length < 3) return null;
  const prices = rows.map(price);
  const lo = Math.log(Math.min(...prices) * 0.8);
  const hi = Math.log(Math.max(...prices) * 1.5);
  const sHi = Math.max(...rows.map((r) => r.score)) + 4;
  const sLo = Math.min(...rows.map((r) => r.score)) - 4;
  const x = (p: number) => ((Math.log(p) - lo) / (hi - lo)) * 100;
  const y = (s: number) => ((sHi - s) / (sHi - sLo)) * 500;

  const best: typeof rows = [];
  for (const r of [...rows].sort((a, b) => price(a) - price(b) || b.score - a.score)) {
    if (!best.length || r.score > best[best.length - 1].score) best.push(r);
  }
  const path = best.map((r, i) => (i ? `H${r1(x(price(r)) * 10)}V${r1(y(r.score))}` : `M${r1(x(price(r)) * 10)} ${r1(y(r.score))}`)).join('') + 'H1000';

  /* Labels: try right, left, above, below, and take the first spot that clears the others. Sized for a 1,200px plot. */
  const W = 1200;
  const taken: number[][] = rows.map((r) => [x(price(r)) * 12 - 9, y(r.score) - 9, x(price(r)) * 12 + 9, y(r.score) + 9]);
  /* The step line counts as taken too, so no label sits on it. */
  best.forEach((r, i) => {
    const x0 = x(price(r)) * 12;
    const x1 = i < best.length - 1 ? x(price(best[i + 1])) * 12 : W;
    taken.push([x0 + 10, y(r.score) - 2, x1, y(r.score) + 2]);
    if (i) taken.push([x0 - 2, y(r.score), x0 + 2, y(best[i - 1].score)]);
  });
  const hit = (b: number[]) => b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > 500 || taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
  const dots = [...rows].sort((a, b) => b.score - a.score).map((r) => {
    const cx = x(price(r)) * 12;
    const cy = y(r.score);
    const w = r.name.length * 8.6;
    const spots: Record<string, number[]> = {
      right: [cx + 12, cy - 11, cx + 14 + w, cy + 11],
      left: [cx - 14 - w, cy - 11, cx - 12, cy + 11],
      above: [cx - 10, cy - 34, cx - 10 + w, cy - 11],
      below: [cx - w / 2, cy + 11, cx + w / 2, cy + 34],
    };
    const side = Object.keys(spots).find((k) => !hit(spots[k])) ?? 'right';
    taken.push(spots[side]);
    return { ...r, x: x(price(r)), y: cy, side, best: best.includes(r) };
  });
  const ticks = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 40, 80, 160].filter((t) => x(t) > 2 && x(t) < 98).map((t) => ({ x: x(t), label: t < 1 ? `$${t.toFixed(2)}` : `$${t}` }));
  return { dots, path, ticks };
}
