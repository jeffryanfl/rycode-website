/**
 * HOME's "Markets at the close". tape.json is shorthand written for the agents
 * that read it ("WTI Feb 80.93 (-0.4%)"). This turns each name it knows into a
 * plain row and skips the rest. Rates never come from the tape: the 30-year
 * comes from economics-rail.json, the file every other yield on the site uses.
 */
import { feedPoints } from './risk-watch';

type Subject = 'economics' | 'ai' | 'risk';
const NAMES: { tape: string; label: string; mark: string; subject: Subject }[] = [
  { tape: 'S&P(?: 500)?', label: 'S&P 500', mark: '', subject: 'economics' },
  { tape: 'Dow', label: 'Dow', mark: '', subject: 'economics' },
  { tape: 'Nasdaq', label: 'Nasdaq', mark: '', subject: 'economics' },
  { tape: 'SMH', label: 'Chip stocks (SMH fund)', mark: '$', subject: 'risk' },
  { tape: 'ANT', label: 'Anthropic', mark: '$', subject: 'ai' },
  { tape: 'WTI(?: [A-Z][a-z]{2})?', label: 'Oil, WTI crude', mark: '$', subject: 'risk' },
  { tape: 'DXY', label: 'US dollar index', mark: '', subject: 'economics' },
  { tape: 'VIX', label: 'VIX, expected stock swings', mark: '', subject: 'risk' },
];

const move = (n: number, size: string) => (n === 0 ? 'no change' : `${n > 0 ? 'up' : 'down'} ${size}`);

export function closingRows(lines: { text?: string }[], date?: string): { label: string; value: string; change: string; subject: Subject }[] {
  const text = lines.map((l) => l.text ?? '').join(' ').replaceAll('\u2212', '-');
  const rows = NAMES.flatMap(({ tape, label, mark, subject }) => {
    const found = text.match(new RegExp(`\\b${tape}:? \\$?([\\d,]+(?:\\.\\d+)?) \\(([+-]?[\\d.]+)%\\)`));
    if (!found) return [];
    const change = Number(found[2]);
    return [{ label, value: `${mark}${found[1]}`, change: move(change, `${Math.abs(change)}%`), subject }];
  });
  const [before, last] = feedPoints({ feed: 'public/economics-rail.json', series: 'yields', key: 'y30' }).slice(-2);
  if (rows.length && last?.date === date) {
    const change = Math.round(((last.y30 as number) - (before.y30 as number)) * 100) / 100;
    rows.push({ label: '30-year Treasury yield', value: `${(last.y30 as number).toFixed(2)}%`, change: move(change, `${Math.abs(change).toFixed(2)} points`), subject: 'risk' });
  }
  return rows;
}
