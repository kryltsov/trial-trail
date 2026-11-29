import type { Rules } from '../rules/types.js';

/**
 * What an employer withholds from a pay: the ATO's Schedule 1, "Statement of formulas for
 * calculating amounts to be withheld", for an employee who has claimed the tax-free threshold.
 *
 * Take-home pay is pay less this amount. It is not pay less the tax worked out at year end: the
 * schedule works in whole dollars of weekly pay and leaves the low income tax offset to the tax
 * return. The coefficients are in the dated rules file.
 */

export type PayFrequency = 'monthly' | 'fortnightly';

/** Guards the "ignore any cents" steps against a figure that is a hair under a whole dollar. */
const HAIR = 1e-9;

/** "Values ending in 50 cents are rounded up to the next dollar." */
function toNearestDollar(amount: number): number {
	return Math.floor(amount + 0.5 + HAIR);
}

/**
 * Weekly: y = ax - b, where x is "the number of whole dollars in the weekly earnings plus 99
 * cents", rounded to the nearest dollar.
 */
function withheldWeekly(earnings: number, rules: Rules): number {
	const x = Math.floor(earnings + HAIR) + 0.99;
	const scale = rules.withholdingScale.value;
	const band = scale.find((row) => x < row.weeklyEarningsLessThan) ?? scale[scale.length - 1];
	return Math.max(0, toNearestDollar(band.a * x - band.b));
}

/**
 * The amount withheld from one pay.
 *
 * Fortnightly: halve the pay, ignore any cents, add 99 cents; twice the weekly amount.
 * Monthly: if the pay ends in 33 cents add one cent; multiply by 3, divide by 13, ignore any
 * cents, add 99 cents; the weekly amount times 13, divided by 3, to the nearest dollar.
 */
export function withheld(pay: number, frequency: 'weekly' | PayFrequency, rules: Rules): number {
	if (frequency === 'weekly') return withheldWeekly(pay, rules);
	if (frequency === 'fortnightly') return withheldWeekly(Math.floor(pay / 2 + HAIR), rules) * 2;
	const cents = Math.round(pay * 100);
	const adjusted = cents % 100 === 33 ? (cents + 1) / 100 : pay;
	return toNearestDollar((withheldWeekly(Math.floor((adjusted * 3) / 13 + HAIR), rules) * 13) / 3);
}

/** How many pays the schedule counts in a year. */
export function paysInYear(frequency: PayFrequency, rules: Rules): number {
	return rules.paysPerYear.value[frequency];
}
