/**
 * Words for "AI build-out and the market" (top of /risk/) and the Risk door on
 * HOME. Pure functions: numbers in, sentences out, no imports, so plain Node can
 * test them. ai-impact.ts gathers the numbers.
 *
 * A drop of 10% from the peak is a correction and 20% is a bear market. These
 * lines say what each measure is doing. They never say one caused another.
 */

export interface ImpactInput {
  /** Monthly data-center spending, millions of dollars: latest, the month before, and the highest month on record. */
  build: { latest: number; previous: number; record: number };
  /** Percent below the 52-week closing peak, 0 or more. */
  chips: number;
  market: number;
  correction: number;
  bear: number;
}

/** "in a bear market", "in a correction", or how far below the peak. `whose` is "its" or "their". */
export function dropState(below: number, correction: number, bear: number, whose: string): string {
  if (below >= bear) return 'in a bear market';
  if (below >= correction) return 'in a correction';
  if (below < 0.05) return `at ${whose} peak`;
  return `${below.toFixed(1)}% below ${whose} peak`;
}

export function buildState(b: ImpactInput['build']): string {
  if (b.latest >= b.record) return 'at a record';
  if (b.latest > b.previous) return 'still climbing';
  if (b.latest < b.previous) return 'slipping';
  return 'flat';
}

export function impactSentence(i: ImpactInput): string {
  const chips = dropState(i.chips, i.correction, i.bear, 'their');
  const market = dropState(i.market, i.correction, i.bear, 'its');
  return `Data-center building is ${buildState(i.build)}, chip stocks are ${chips}, and the S&P 500 is ${market}.`;
}
