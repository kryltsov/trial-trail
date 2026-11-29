import type { Rules, TaxScale } from '../rules/types.js';

/**
 * Tax worked out at year end, for a resident with one job and nothing else: tax on taxable income
 * at the year's legislated rates, less the low income tax offset, plus the Medicare levy.
 *
 * The levy is charged in full on every income. The law reduces it for low incomes; v1 leaves that
 * out, and a run flags a pay it would apply to.
 *
 * A financial year is named by the year it ends in (2027 is 2026-27).
 */

/** The resident rates in force for a financial year: the latest scale that has started by then. */
function scaleFor(financialYear: number, rules: Rules): TaxScale {
	const scales = rules.residentTaxScales.value;
	let chosen = scales[0];
	for (const scale of scales) {
		if (scale.fromFinancialYear <= financialYear && scale.fromFinancialYear >= chosen.fromFinancialYear) chosen = scale;
	}
	return chosen;
}

/** Tax on taxable income, before any offset or levy. */
export function incomeTax(income: number, financialYear: number, rules: Rules): number {
	const { brackets } = scaleFor(financialYear, rules);
	let tax = 0;
	for (let n = 0; n < brackets.length; n++) {
		const top = n + 1 < brackets.length ? brackets[n + 1].over : Infinity;
		const inBand = Math.min(income, top) - brackets[n].over;
		if (inBand > 0) tax += inBand * brackets[n].rate;
	}
	return tax;
}

/** The low income tax offset: the full amount, then two tapers, then nil. */
export function lowIncomeTaxOffset(income: number, rules: Rules): number {
	const offset = rules.lowIncomeTaxOffset.value;
	if (income <= offset.firstTaperAbove) return offset.full;
	if (income <= offset.secondTaperAbove) return offset.full - offset.firstTaperRate * (income - offset.firstTaperAbove);
	if (income < offset.nilFrom) return Math.max(0, offset.secondTaperAmount - offset.secondTaperRate * (income - offset.secondTaperAbove));
	return 0;
}

/** The Medicare levy, in full. */
export function medicareLevy(income: number, rules: Rules): number {
	return Math.max(0, income) * rules.medicareLevy.value;
}

/** Tax for the year: tax on income less the offset (never below nil), plus the levy. */
export function yearEndTax(income: number, financialYear: number, rules: Rules): number {
	return Math.max(0, incomeTax(income, financialYear, rules) - lowIncomeTaxOffset(income, rules)) + medicareLevy(income, rules);
}
