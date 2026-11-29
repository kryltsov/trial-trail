import { expect } from 'vitest';
import type { ChartRun, SuperPaysLoan } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { expectCents, expectDollars } from './expect.js';

/**
 * Step 17 of the simple version (F97 item 3): the chart run's `superPaysLoan` when a pension is
 * worked out, failing loudly when it is not.
 */
export type Paid = Extract<SuperPaysLoan, { kind: 'paid' }>;

export function paidFrom(chart: ChartRun): Paid {
	const pays = chart.superPaysLoan;
	if (pays.kind !== 'paid') throw new Error(`No payment from super was worked out: ${pays.kind}`);
	return pays;
}

type Row = [year: number, month: number, row: number, ofTheDay: number, today: number];

/**
 * Each payment's month, its amount in dollars of the day and in today's dollars, against a table
 * worked out by hand. The hand method reads the chart's own rows, which are rounded to the cent, so
 * the first payment of a table is checked to the cent and the later ones, a few cents apart at most
 * after months of rounding, to the dollar.
 */
export function expectPayments(paid: { date: { year: number; month: number }; row: number; amount: { ofTheDay: number; today: number } }[], table: Row[]) {
	expect(paid.map((p) => [p.date.year, p.date.month, p.row])).toEqual(table.map(([year, month, row]) => [year, month, row]));
	table.forEach(([year, month, , ofTheDay, today], n) => {
		const check = n === 0 ? expectCents : expectDollars;
		check(paid[n].amount.ofTheDay, ofTheDay, `${month}/${year}, dollars of the day`);
		check(paid[n].amount.today, today, `${month}/${year}, today's dollars`);
	});
}
