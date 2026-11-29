import type { LowIncomeSuperTaxOffset, Rules } from '../rules/types.js';

/**
 * The low income super tax offset: a payment into super after the year ends, of a share of that
 * year's before-tax contributions, for a person whose income is not above a limit.
 *
 * The income the law tests is adjusted taxable income, which adds salary sacrifice back onto
 * taxable income. For one job that is the salary before any sacrifice, the same in both trails.
 *
 * The engine does not add the offset to either trail. A run flags the years it would have added
 * to the super trail's side.
 */

/** The offset's figures in force for a financial year: the latest entry that has started by then. */
export function superOffsetFor(financialYear: number, rules: Rules): LowIncomeSuperTaxOffset | undefined {
	let chosen: LowIncomeSuperTaxOffset | undefined;
	for (const entry of rules.lowIncomeSuperTaxOffset.value) {
		if (entry.fromFinancialYear <= financialYear && (chosen === undefined || entry.fromFinancialYear >= chosen.fromFinancialYear)) chosen = entry;
	}
	return chosen;
}

/** The offset for one year, on an income and that year's before-tax contributions. */
export function lowIncomeSuperOffset(income: number, contributions: number, financialYear: number, rules: Rules): number {
	const offset = superOffsetFor(financialYear, rules);
	if (offset === undefined || income > offset.incomeLimit || contributions <= 0) return 0;
	return Math.min(offset.maximum, Math.max(offset.minimum, offset.rate * contributions));
}
