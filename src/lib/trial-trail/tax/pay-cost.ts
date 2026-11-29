import type { Rules } from '../rules/types.js';
import { paysInYear, withheld, type PayFrequency } from './withholding.js';

/**
 * What a salary sacrifice takes out of each pay, and the way back: from what the visitor could
 * spare from each pay to the salary sacrifice a year, before tax, that takes that much out.
 *
 * Both use one sum: the take-home pay without the sacrifice, less the take-home pay with it, by
 * the ATO's withholding formulas. The run's "out of each pay" figure (`takeHomeChange` in
 * `result.ts`) is the same function, so the page's line under the field and the run cannot differ.
 *
 * The way back. The amount withheld is always whole dollars, so the amount spared each pay is the
 * sacrifice each pay less a whole number of dollars, k: the fall in tax withheld. Each whole-dollar
 * k is tried; the sacrifice a year is pays x (spared + k), and it is kept when the formulas give
 * that same fall. Because the formulas work in whole dollars of weekly pay, one figure spared can
 * match two or three sacrifices a year apart (about $50 to $60 a year apart, as measured in step
 * 5b's plan). All are returned, lowest first.
 */

export interface PayFigures {
	/** The salary a year before tax and before any salary sacrifice. */
	salary: number;
	/** The salary sacrifice already in place, a year. It comes off the pay first. */
	existingSacrificePerYear: number;
	frequency: PayFrequency;
}

export interface SacrificeFromPay {
	/** Every sacrifice a year that takes the amount spared out of each pay, lowest first. */
	matches: number[];
	lowest: number;
	highest: number;
}

const toCent = (amount: number) => Math.round(amount * 100) / 100;

/** What the sacrifice takes out of each pay, at full precision. */
export function payCost(pay: PayFigures & { sacrificePerYear: number }, rules: Rules): number {
	const pays = paysInYear(pay.frequency, rules);
	const payWithout = (pay.salary - pay.existingSacrificePerYear) / pays;
	const payWith = (pay.salary - pay.existingSacrificePerYear - pay.sacrificePerYear) / pays;
	const takeHome = (each: number) => each - withheld(each, pay.frequency, rules);
	return takeHome(payWithout) - takeHome(payWith);
}

/**
 * The salary sacrifices a year that take `sparedPerPay` out of each pay. Null when the amount is
 * below $0, or when no sacrifice smaller than the pay left after the existing sacrifice takes
 * that much out.
 */
export function sacrificeFromPay(pay: PayFigures & { sparedPerPay: number }, rules: Rules): SacrificeFromPay | null {
	const spared = pay.sparedPerPay;
	if (!(spared >= 0)) return null;
	const pays = paysInYear(pay.frequency, rules);
	const payLeft = pay.salary - pay.existingSacrificePerYear;
	const payWithout = payLeft / pays;
	const withheldWithout = withheld(payWithout, pay.frequency, rules);
	const matches: number[] = [];
	// The fall in tax withheld is less than the sacrifice each pay, so it is less than the amount
	// spared: the amount spared itself is a safe upper limit for the search.
	const limit = Math.ceil(spared);
	for (let k = 0; k <= limit; k++) {
		const sacrifice = toCent(pays * (spared + k));
		if (sacrifice >= payLeft) break;
		if (withheldWithout - withheld((payLeft - sacrifice) / pays, pay.frequency, rules) === k) matches.push(sacrifice);
	}
	if (matches.length === 0) return null;
	return { matches, lowest: matches[0], highest: matches[matches.length - 1] };
}
