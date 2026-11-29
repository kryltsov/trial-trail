import type { Rules } from '../rules/types.js';
import { concessionalCap, maximumContributionBase } from '../tax/contribution-limits.js';
import { yearEndTax } from '../tax/income-tax.js';
import type { RunInputs } from './check-inputs.js';

/**
 * One financial year's amounts, worked out once and then spread evenly over the year's months.
 * Every amount is for a whole year, in that year's dollars, at full precision.
 */
export interface YearFigures {
	/** The year it ends in: 2027 is 2026-27. */
	financialYear: number;
	/** How many of its months fall inside the run. Counted as the run is laid out. */
	months: number;
	/** How many of those months the extra amount is added in: none after the goal month. */
	extraMonths: number;
	salary: number;
	cap: number;
	employerCeiling: number;
	employerContribution: number;
	existingSacrifice: number;
	room: number;
	extraAsked: number;
	extraUsed: number;
	offsetDeposit: number;
	superContribution: number;
	/** The pay tax is worked out on in the super trail: salary less everything sacrificed. */
	lowestTaxablePay: number;
}

/**
 * The room under the cap in a financial year: the year's cap, less the employer's contribution on
 * the salary up to the employer's ceiling, less the salary sacrifice already in place, never below
 * zero. Whole-year figures. The run's years and the room shown before a run both use this one sum.
 */
export function capRoom(financialYear: number, salary: number, existingSacrifice: number, wageGrowth: number, rules: Rules) {
	const cap = concessionalCap(financialYear, wageGrowth, rules);
	const employerCeiling = maximumContributionBase(financialYear, wageGrowth, rules);
	const employerContribution = rules.superGuaranteeRate.value * Math.min(salary, employerCeiling);
	const room = Math.max(0, cap - employerContribution - existingSacrifice);
	return { cap, employerCeiling, employerContribution, room };
}

/**
 * A financial year's figures.
 *
 * `growth` is how far the salary has grown since the start of the run (1 in the first year). The
 * existing sacrifice and the extra amount grow by the same factor, so each stays the same share
 * of pay.
 *
 * The amount tested is the extra amount or the room under the cap, whichever is smaller, and it
 * is the same in both trails. The super trail puts it in super, less the contributions tax. The
 * offset trail puts in the offset what is left of it after the year-end tax it would have borne:
 * the tax on the pay with it, less the tax on the pay without it.
 */
export function yearFigures(financialYear: number, growth: number, inputs: RunInputs, rules: Rules): YearFigures {
	const salary = inputs.salary * growth;
	const existingSacrifice = inputs.existingSacrificePerYear * growth;
	const { cap, employerCeiling, employerContribution, room } = capRoom(financialYear, salary, existingSacrifice, inputs.wageGrowth, rules);
	const extraAsked = inputs.extraPerYear * growth;
	const extraUsed = Math.min(extraAsked, room);

	const payWithout = salary - existingSacrifice;
	const payWith = payWithout - extraUsed;
	const taxOnTheAmount = yearEndTax(payWithout, financialYear, rules) - yearEndTax(payWith, financialYear, rules);
	const afterContributionsTax = 1 - rules.contributionsTax.value;

	return {
		financialYear,
		months: 0,
		extraMonths: 0,
		salary,
		cap,
		employerCeiling,
		employerContribution,
		existingSacrifice,
		room,
		extraAsked,
		extraUsed,
		offsetDeposit: extraUsed - taxOnTheAmount,
		superContribution: extraUsed * afterContributionsTax,
		lowestTaxablePay: payWith
	};
}
