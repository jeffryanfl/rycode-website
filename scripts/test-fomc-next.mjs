#!/usr/bin/env node
/** node --experimental-strip-types scripts/test-fomc-next.mjs */
import { readFileSync } from 'node:fs';
import { nextFomcLine } from '../src/lib/fomc-text.ts';

const { meetings } = JSON.parse(readFileSync(new URL('../src/data/fomc-meetings.json', import.meta.url)));
const cases = [
  ['2026-12-26', '26 to 27 Jan 2027: the next FOMC meeting.'],
  ['2027-01-27', '26 to 27 Jan 2027: the next FOMC meeting.'],
  ['2027-01-28', '16 to 17 Mar 2027: the next FOMC meeting.'],
  ['2027-11-18', '25 to 26 Jan 2028: the next FOMC meeting.'],
  ['2028-01-27', 'The next FOMC meeting.'],
];
let failed = 0;
for (const [day, want] of cases) {
  const got = nextFomcLine(day, meetings);
  if (got === want) console.log(`ok   ${day}: ${got}`);
  else { console.error(`FAIL ${day}: expected "${want}", got "${got}"`); failed++; }
}
process.exit(failed ? 1 : 0);
