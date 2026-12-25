/**
 * How the AI build-out is showing up in the market, read at build time from the
 * same feed and 52-week windows as the "AI build-out contagion" row
 * (src/data/risk-watch.json), so the numbers always match it.
 */
import { chainStepWindows, dateLabel, feedPoints, type StepWindow } from './risk-watch';
import { dropState, impactSentence } from './ai-impact-text';

interface Drop {
  dates: string[];
  /** Percent below the highest close so far in the window, as zero or a negative number. */
  drops: number[];
  below: number;
  peakLabel: string;
  worst: { below: number; dateLabel: string };
}

function drop(step: StepWindow): Drop {
  let peak = -Infinity;
  let peakDate = '';
  const dates: string[] = [];
  const drops: number[] = [];
  for (const p of step.windowPoints) {
    const close = p[step.key] as number;
    if (close >= peak) {
      peak = close;
      peakDate = p.date;
    }
    dates.push(p.date);
    drops.push((close / peak - 1) * 100);
  }
  const worst = Math.min(...drops);
  return {
    dates,
    drops,
    below: -drops[drops.length - 1],
    peakLabel: dateLabel(peakDate),
    worst: { below: -worst, dateLabel: dateLabel(dates[drops.lastIndexOf(worst)]) },
  };
}

export function aiImpact() {
  const w = chainStepWindows('ai-contagion');
  const level = (label: string) => {
    const found = w.chips.riskLines.find((l) => l.label === label);
    if (!found) throw new Error(`AI IMPACT: the chips step needs a "${label}" line`);
    return found.fromPeak * 100;
  };
  const correction = level('correction');
  const bear = level('bear market');
  const chips = drop(w.chips);
  const market = drop(w.market);

  /* Both lines share one set of dates, so a day only one of them has is left out. */
  const marketAt = new Map(market.dates.map((d, i) => [d, market.drops[i]]));
  const shared = chips.dates.flatMap((date, i) =>
    marketAt.has(date) ? [{ date, chips: chips.drops[i], market: marketAt.get(date)! }] : [],
  );

  const months = feedPoints({ feed: 'public/ai-contagion.json', series: 'datacenter', key: 'value' });
  const values = months.map((p) => p.value as number);
  const latest = months[months.length - 1];
  const build = { latest: values[values.length - 1], previous: values[values.length - 2], record: Math.max(...values) };

  return {
    correction,
    bear,
    shared,
    asOf: w.chips.last.date,
    chips: { ...chips, state: dropState(chips.below, correction, bear, 'their'), crossed: chips.below >= bear },
    market: { ...market, state: dropState(market.below, correction, bear, 'its') },
    build: {
      billions: `$${(build.latest / 1000).toFixed(1)}B`,
      month: dateLabel(latest.date).replace(/^\d+ /, ''),
      status: typeof latest.status === 'string' ? latest.status : undefined,
      isRecord: build.latest >= build.record,
      since: months[0].date.slice(0, 4),
      yearAgo: months.length > 12 ? (build.latest / values[values.length - 13] - 1) * 100 : null,
    },
    top10: w.market.extra && w.market.extraKey ? (w.market.extra[w.market.extraKey] as number) : null,
    sentence: impactSentence({ build, chips: chips.below, market: market.below, correction, bear }),
  };
}
