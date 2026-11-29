import type { Rules } from '../rules/types.js';
import { paysInYear, withheld, type PayFrequency } from './withholding.js';

/**
 * Work back from take-home pay to the salary before tax.
 *
 * Take-home pay is pay less what the employer withholds, and the amount withheld is always whole
 * dollars. So the pay is the take-home figure plus a whole number of dollars. Each whole-dollar
 * amount is tried: it is kept when the ATO's formula, applied to take-home plus that amount, gives
 * the same amount back.
 *
 * Because the formula works in whole dollars of weekly pay, one take-home figure can match two or
 * three pays a few dollars apart. All of them are returned, as salaries a year.
 *
 * Salary sacrifice already in place lowers the pay the formula is applied to, so it is added back:
 * salary = pay x pays in a year + the amount sacrificed in a year.
 */

export interface SalaryFromTakeHome {
	/** Every salary a year that gives the take-home figure, lowest first. */
	matches: number[];
	lowest: number;
	highest: number;
}

export interface TakeHome {
	takeHome: number;
	frequency: PayFrequency;
	existingSacrificePerYear: number;
}

/** Null when no salary gives that take-home pay. */
export function salaryFromTakeHome(pay: TakeHome, rules: Rules): SalaryFromTakeHome | null {
	if (!(pay.takeHome > 0)) return null;
	const pays = paysInYear(pay.frequency, rules);
	const matches: number[] = [];
	// Withholding is less than the pay, so it is less than the take-home figure times any rate a
	// scale could reach. The take-home figure itself is a safe upper limit for the search.
	const limit = Math.ceil(pay.takeHome);
	for (let dollars = 0; dollars <= limit; dollars++) {
		const eachPay = Math.round((pay.takeHome + dollars) * 100) / 100;
		if (withheld(eachPay, pay.frequency, rules) === dollars) matches.push(eachPay * pays + pay.existingSacrificePerYear);
	}
	if (matches.length === 0) return null;
	return { matches, lowest: matches[0], highest: matches[matches.length - 1] };
}
