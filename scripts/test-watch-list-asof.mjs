#!/usr/bin/env node
/**
 * Watch-list "as of" must ignore forward borrowing estimates in debt-refi.json.
 * node scripts/test-watch-list-asof.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { latestSettledDate } from '../src/lib/watch-list-asof.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const debtRefi = JSON.parse(fs.readFileSync(path.join(root, 'public/debt-refi.json'), 'utf8'));

let failed = 0;

const borrowing = debtRefi.series.find((s) => s.id === 'borrowing');
const asOfBorrow = latestSettledDate(borrowing.points);
if (asOfBorrow.includes('2027')) {
  console.error(`FAIL: borrowing settled as-of must not be a 2027 estimate quarter, got ${asOfBorrow}`);
  failed++;
} else {
  console.log(`ok   borrowing settled as-of ${asOfBorrow} (latest estimate quarter ignored)`);
}

const pool = borrowing.points.filter((p) => p.status !== 'estimate');
const lastEstimate = borrowing.points[borrowing.points.length - 1];
if (lastEstimate.status !== 'estimate') {
  console.error('FAIL: expected last borrowing point to be an estimate in fixture feed');
  failed++;
} else if (asOfBorrow !== pool[pool.length - 1].date) {
  console.error(`FAIL: expected ${pool[pool.length - 1].date}, got ${asOfBorrow}`);
  failed++;
}

const empty = latestSettledDate([]);
if (empty !== '') {
  console.error('FAIL: empty points should return empty string');
  failed++;
}

const onlyEst = latestSettledDate([
  { date: '2027-01-01', status: 'estimate', value: 1 },
]);
if (onlyEst !== '2027-01-01') {
  console.error('FAIL: all-estimate series should fall back to latest point');
  failed++;
}

process.exit(failed ? 1 : 0);