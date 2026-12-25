/**
 * Rows for the compare table on /ai/ (src/components/ModelCompare.astro).
 * Everything comes from src/data/model-facts.json plus the AA scores in
 * public/ai-benchmarks.json. Add a model there and it shows up here.
 */
import fs from 'node:fs';
import path from 'node:path';
import factsJson from '../data/model-facts.json';
import { factsFor, isArchived, isComparableAa, type ModelFacts } from './model-facts';

const MAKERS: Record<string, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  xai: 'xAI',
  google: 'Google',
  meta: 'Meta',
  deepseek: 'DeepSeek',
  reflection: 'Reflection',
  typesafe: 'TypeSafe',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface CompareRow {
  href: string;
  name: string;
  maker: string;
  /** Preview or limited access. Current models carry no tag. */
  tag?: string;
  kind?: string;
  flagship: boolean;
  weights?: 'open' | 'planned';
  score?: number;
  priceIn?: string;
  priceOut?: string;
  /** Shown across both price cells when the price is not per million tokens. */
  priceText?: string;
  released?: string;
  releasedSort?: number;
  checked?: string;
  checkedSort?: number;
}

/** First "21 Dec 2026" in a label, as text and as a sortable 20261221. */
export function firstDate(label?: string): { text: string; sort: number } | undefined {
  const m = /(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(label ?? '');
  if (!m) return undefined;
  return { text: m[0], sort: Number(m[3]) * 10000 + (MONTHS.indexOf(m[2]) + 1) * 100 + Number(m[1]) };
}

/** "$4 in, $20 out (under 200k)" becomes $4 and $20. Anything else stays as text. */
export function splitPrice(price?: string): { in?: string; out?: string; text?: string } {
  if (!price) return {};
  const m = /^(\$[\d.]+) in, (\$[\d.]+) out/.exec(price);
  return m ? { in: m[1], out: m[2] } : { text: price };
}

function makerOf(f: ModelFacts): string {
  const maker = f.maker ?? MAKERS[f.href.split('/')[3]];
  if (!maker) throw new Error(`MODEL COMPARE: no maker for ${f.href}. Add "maker" to its row in src/data/model-facts.json.`);
  return maker;
}

function flagshipHrefs(): Set<string> {
  const raw = fs.readFileSync(path.join(process.cwd(), 'public', 'ai-benchmarks.json'), 'utf8');
  return new Set((JSON.parse(raw).labs ?? []).map((row: { doorHref?: string }) => row.doorHref));
}

/** Every model that is still offered. Older models live in the archive; apps and features on the lab pages. */
export function compareRows(): CompareRow[] {
  const flagships = flagshipHrefs();
  return Object.keys((factsJson as { models: object }).models)
    .map((href) => factsFor(href)!)
    .filter((f) => !isArchived(f) && f.status !== 'product' && f.status !== 'feature')
    .map((f) => {
      const price = splitPrice(f.price);
      const released = firstDate(f.released);
      const checked = firstDate(f.checked);
      return {
        href: f.href,
        name: f.name,
        maker: makerOf(f),
        tag: f.status === 'preview' ? 'Preview' : f.status === 'limited' ? 'Limited access' : undefined,
        kind: f.kind,
        flagship: flagships.has(f.href),
        weights: f.weights,
        score: isComparableAa(f) ? f.aa!.value : undefined,
        priceIn: price.in,
        priceOut: price.out,
        priceText: price.text,
        released: released?.text,
        releasedSort: released?.sort,
        checked: checked?.text,
        checkedSort: checked?.sort,
      };
    })
    .sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) ||
        (b.releasedSort ?? 0) - (a.releasedSort ?? 0) ||
        a.name.localeCompare(b.name),
    );
}

/** The most recent releases, newest first. */
export function newestRows(rows: CompareRow[], count: number): CompareRow[] {
  return rows
    .filter((r) => r.releasedSort)
    .sort((a, b) => b.releasedSort! - a.releasedSort! || (b.score ?? -1) - (a.score ?? -1))
    .slice(0, count);
}
