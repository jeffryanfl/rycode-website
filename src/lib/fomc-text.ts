/**
 * The "next FOMC meeting" line for a brief's watch list. Pure: the day and the
 * schedule in, a sentence out, so it moves on by itself after each meeting.
 * Dates live in src/data/fomc-meetings.json. Test: node --experimental-strip-types scripts/test-fomc-next.mjs
 */
export type FomcMeeting = { start: string; end: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `today` is a YYYY-MM-DD day in New York. A meeting counts until its last day is over. */
export function nextFomcLine(today: string, meetings: FomcMeeting[]): string {
  const next = [...meetings].sort((a, b) => a.end.localeCompare(b.end)).find((m) => m.end >= today);
  if (!next) return 'The next FOMC meeting.';
  const [y1, m1, d1] = next.start.split('-').map(Number);
  const [y2, m2, d2] = next.end.split('-').map(Number);
  const start = y1 === y2 && m1 === m2 ? `${d1}` : `${d1} ${MONTHS[m1 - 1]}${y1 === y2 ? '' : ` ${y1}`}`;
  return `${start} to ${d2} ${MONTHS[m2 - 1]} ${y2}: the next FOMC meeting.`;
}
