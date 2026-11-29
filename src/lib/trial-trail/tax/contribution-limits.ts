import type { Rules } from '../rules/types.js';
import { wholePower } from '../shared/money.js';

/**
 * The concessional contributions cap and the employer's ceiling, for a financial year at or after
 * the one the rules file is for. A financial year is named by the year it ends in.
 *
 * Both are assumptions for a later year, not amounts fixed by law: the law indexes the cap to
 * earnings that have not happened yet. The engine grows it with the wage-growth figure it is
 * handed (the owner's F10 decision), in the steps the Act sets.
 */

/** Round down to a multiple of `step`, working in cents so a figure a hair under a step holds. */
function downToStep(amount: number, step: number): number {
	return Math.floor(Math.round(amount * 100) / (step * 100)) * step;
}

/**
 * The cap for a financial year: this year's cap grown by wage growth for each year since, rounded
 * down to a multiple of the Act's rounding amount (Income Tax Assessment Act 1997, s 960-285(2)).
 * It never falls below this year's cap: the Act does not index an amount downwards (s 960-285(4)).
 */
export function concessionalCap(financialYear: number, wageGrowth: number, rules: Rules): number {
	const base = rules.concessionalCap.value;
	const yearsOn = Math.max(0, financialYear - rules.financialYear);
	const grown = base * wholePower(1 + wageGrowth, yearsOn);
	if (grown <= base) return base;
	return downToStep(grown, rules.concessionalCapStep.value);
}

/**
 * The pay above which an employer need not pay the super guarantee: the cap x 100 / the guarantee
 * percentage. While the cap is this year's, it is the figure the ATO publishes. Once the cap has
 * grown, it is worked out from the grown cap and rounded down the way the published figure is.
 */
export function maximumContributionBase(financialYear: number, wageGrowth: number, rules: Rules): number {
	const cap = concessionalCap(financialYear, wageGrowth, rules);
	if (cap === rules.concessionalCap.value) return rules.maximumContributionBase.value;
	return downToStep(cap / rules.superGuaranteeRate.value, rules.maximumContributionBaseStep.value);
}
