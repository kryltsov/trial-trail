import { RULES_2026_27 } from '../../rules/2026-27.js';
import type { Rule, Rules } from '../../rules/types.js';
import { LOAN_RATE_PRESETS, PRICE_GROWTH_PRESET, SUPER_RETURN_PRESETS, WAGE_GROWTH_PRESET } from '../presets.js';
import { RATE_TODAY, type RateToday } from '../rate-today.js';
import { LIMITS } from './fields.js';
import { dollars, financialYear, fixed, longDate, monthYear, percentPlain } from './format.js';

/**
 * The figures a sentence quotes that are not the visitor's: the law's (the cap, the 12%, the ages)
 * and the button figures. No sentence in `text.ts` has one typed into it. Each is read here from
 * the dated rules file or from `presets.ts`, so the 1 July update changes one file and every
 * sentence follows.
 */
export interface Facts {
	/** The financial year the rules are for: 2026-27. */
	rulesYear: string;
	/** The financial year before it: 2025-26. */
	previousYear: string;
	/**
	 * The day by which every rule had been checked: the earliest of the rules' own days, 11 October
	 * 2026 (the owner, 2026-10-13). A rule checked later does not make the others look freshly
	 * checked; each rule's own day is in the rules table.
	 */
	rulesChecked: string;
	/** The first and last day the rules cover: 1 July 2026, 30 June 2027. */
	rulesStart: string;
	rulesEnd: string;

	cap: string;
	capStep: string;
	superGuarantee: string;
	employerCeiling: string;
	contributionsTax: string;
	division293: string;
	levy: string;
	levyFullFrom: string;
	/** The low income super tax offset's figures, one entry for each year they change. */
	superOffset: SuperOffsetFacts[];

	preservationAge: string;
	lastAgeBefore: string;
	unrestrictedAge: string;
	/** ASIC's assumed retirement age, used when no retirement age is entered: 67. */
	assumedRetirementAge: string;
	/** The last age before the unrestricted access age: 64, the end of "From 60 to 64" (step 5u). */
	lastAgeBeforeUnrestricted: string;
	ttrMaximum: string;
	/** The least a pension has to pay out in a year, under the unrestricted access age: 4%. */
	ttrMinimum: string;
	/** Pays in a year: 12 monthly, 26 fortnightly. */
	paysMonthly: string;
	paysFortnightly: string;

	lowestRateNow: string;
	lowestRateNext: string;
	lowestRateNextFrom: string;
	thirdThreshold: string;
	fourthThreshold: string;
	/** The example the limitations use: a salary, and the years it takes to pass the third threshold. */
	thresholdSalary: string;
	thresholdYears: string;
	/**
	 * The salary drawer's example of a package that includes super: a salary of $100,000, and the
	 * package it makes with the employer's 12% on top, $112,000. Worked out, never typed.
	 */
	packageSalary: string;
	packageWithSuper: string;

	loanLow: string;
	loanBaseline: string;
	loanHigh: string;
	superLow: string;
	superBaseline: string;
	superHigh: string;
	wage: string;
	price: string;
	/** The two baselines' difference, in percentage points: 2.1. */
	baselineGap: string;
	/** The day the button figures were checked. */
	presetsChecked: string;
	/** The loan rate drawer's "Today's rate", from one dated fact (`rate-today.ts`). */
	rateToday: RateTodayFacts;

	youngestAge: string;
	oldestRetirementAge: string;
	longestLoanYears: string;
	highestRate: string;
	lowestSuperReturn: string;
	lowestGrowth: string;
}

/** The low income super tax offset from one financial year until the next entry. */
export interface SuperOffsetFacts {
	/** The year it starts, named by the year it ends in: 2028 is 2027-28. */
	fromFinancialYear: number;
	rate: string;
	maximum: string;
	incomeLimit: string;
}

/** The latest published average loan rate and the cash rate moves since, as a sentence quotes them. */
export interface RateTodayFacts {
	/** "August 2026". */
	month: string;
	/** "6.2%". */
	rate: string;
	/** The day the RBA's pages were read: "5 November 2026". */
	checked: string;
	/** How many times the cash rate target has moved since that month. */
	moveCount: number;
	/** Whether every move was a rise. */
	allRises: boolean;
	/** The size of each move in percentage points, "0.25", or null when they differ. */
	moveSize: string | null;
	/** The day each move took effect: "30 September", "4 November 2026" (the year only where it changes, and on the last). */
	moveDays: string[];
	/** All the moves added up, in percentage points: "0.5". */
	movesTotal: string;
	/** The cash rate target after them: "4.85%". */
	target: string;
	/** Whether the month's rate is the same figure as the high button. */
	sameAsHigh: boolean;
	/** Whether the month's rate plus all the moves is above the high button. */
	movesTakeItAboveHigh: boolean;
}

/** A salary for the limitations' example of a threshold being crossed. Not a rule. */
const THRESHOLD_EXAMPLE_SALARY = 80_000;

/** A salary for the salary drawer's example of a package that includes super. Not a rule. */
const PACKAGE_EXAMPLE_SALARY = 100_000;

/** Percentage points from a fraction of one, as few places as it needs: 0.005 is "0.5". */
function points(change: number): string {
	return `${Math.round(change * 100_000) / 1000}`;
}

/** The days the moves took effect. A day carries its year where the next day's year differs, and the last always does. */
function moveDays(moves: RateToday['movesSince']): string[] {
	return moves.map((move, n) => {
		const whole = longDate(move.effective);
		const last = n === moves.length - 1;
		const yearChanges = !last && moves[n + 1].effective.slice(0, 4) !== move.effective.slice(0, 4);
		return last || yearChanges ? whole : whole.slice(0, whole.lastIndexOf(' '));
	});
}

export function rateTodayFacts(today: RateToday = RATE_TODAY): RateTodayFacts {
	const changes = today.movesSince.map((move) => move.change);
	const total = changes.reduce((sum, change) => sum + change, 0);
	const high = LOAN_RATE_PRESETS.high.value;
	return {
		month: monthYear(today.month),
		rate: percentPlain(today.rate),
		checked: longDate(today.checked),
		moveCount: changes.length,
		allRises: changes.every((change) => change > 0),
		moveSize: changes.length > 0 && changes.every((change) => change === changes[0]) ? points(changes[0]) : null,
		moveDays: moveDays(today.movesSince),
		movesTotal: points(total),
		target: percentPlain(today.cashRateTarget),
		sameAsHigh: percentPlain(today.rate) === percentPlain(high),
		movesTakeItAboveHigh: today.rate + total > high
	};
}

function allCheckedBy(rules: Rules): string {
	let earliest = '';
	for (const value of Object.values(rules)) {
		const checked = (value as Partial<Rule<unknown>>).checked;
		if (typeof checked === 'string' && (earliest === '' || checked < earliest)) earliest = checked;
	}
	return earliest;
}

export function factsFrom(rules: Rules = RULES_2026_27): Facts {
	const scales = rules.residentTaxScales.value;
	const now = scales[0];
	const next = scales[scales.length - 1];
	const third = now.brackets[2].over;
	const wage = WAGE_GROWTH_PRESET.value;
	const yearsToThird = Math.log(third / THRESHOLD_EXAMPLE_SALARY) / Math.log(1 + wage);
	const pad = (month: number) => String(month).padStart(2, '0');

	return {
		rulesYear: financialYear(rules.financialYear),
		previousYear: financialYear(rules.financialYear - 1),
		rulesChecked: longDate(allCheckedBy(rules)),
		rulesStart: longDate(`${rules.startsOn.year}-${pad(rules.startsOn.month)}-01`),
		rulesEnd: longDate(`${rules.financialYear}-06-30`),

		cap: dollars(rules.concessionalCap.value),
		capStep: dollars(rules.concessionalCapStep.value),
		superGuarantee: percentPlain(rules.superGuaranteeRate.value),
		employerCeiling: dollars(rules.maximumContributionBase.value),
		contributionsTax: percentPlain(rules.contributionsTax.value),
		division293: dollars(rules.division293Threshold.value),
		levy: percentPlain(rules.medicareLevy.value),
		levyFullFrom: dollars(rules.medicareLevyFullFrom.value),
		superOffset: rules.lowIncomeSuperTaxOffset.value.map((entry) => ({
			fromFinancialYear: entry.fromFinancialYear,
			rate: percentPlain(entry.rate),
			maximum: dollars(entry.maximum),
			incomeLimit: dollars(entry.incomeLimit)
		})),

		preservationAge: `${rules.preservationAge.value}`,
		lastAgeBefore: `${rules.preservationAge.value - 1}`,
		unrestrictedAge: `${rules.unrestrictedAccessAge.value}`,
		assumedRetirementAge: `${rules.assumedRetirementAge.value}`,
		lastAgeBeforeUnrestricted: `${rules.unrestrictedAccessAge.value - 1}`,
		ttrMaximum: percentPlain(rules.ttrMaximumDraw.value),
		ttrMinimum: percentPlain(rules.ttrMinimumDraw.value),
		paysMonthly: `${rules.paysPerYear.value.monthly}`,
		paysFortnightly: `${rules.paysPerYear.value.fortnightly}`,

		lowestRateNow: percentPlain(now.brackets[0].rate),
		lowestRateNext: percentPlain(next.brackets[0].rate),
		lowestRateNextFrom: longDate(`${next.fromFinancialYear - 1}-07-01`),
		thirdThreshold: dollars(third),
		fourthThreshold: dollars(now.brackets[3].over),
		thresholdSalary: dollars(THRESHOLD_EXAMPLE_SALARY),
		thresholdYears: `${Math.round(yearsToThird)}`,
		packageSalary: dollars(PACKAGE_EXAMPLE_SALARY),
		packageWithSuper: dollars(PACKAGE_EXAMPLE_SALARY * (1 + rules.superGuaranteeRate.value)),

		loanLow: percentPlain(LOAN_RATE_PRESETS.low.value),
		loanBaseline: percentPlain(LOAN_RATE_PRESETS.baseline.value),
		loanHigh: percentPlain(LOAN_RATE_PRESETS.high.value),
		superLow: percentPlain(SUPER_RETURN_PRESETS.low.value),
		superBaseline: percentPlain(SUPER_RETURN_PRESETS.baseline.value),
		superHigh: percentPlain(SUPER_RETURN_PRESETS.high.value),
		wage: percentPlain(wage),
		price: percentPlain(PRICE_GROWTH_PRESET.value),
		baselineGap: fixed((SUPER_RETURN_PRESETS.baseline.value - LOAN_RATE_PRESETS.baseline.value) * 100, 1),
		presetsChecked: longDate(LOAN_RATE_PRESETS.baseline.checked),
		rateToday: rateTodayFacts(),

		youngestAge: `${LIMITS.youngestAge}`,
		oldestRetirementAge: `${LIMITS.oldestRetirementAge}`,
		longestLoanYears: `${LIMITS.longestLoanYears}`,
		highestRate: `${LIMITS.highestRate}%`,
		lowestSuperReturn: `${-LIMITS.lowestSuperReturn}%`,
		lowestGrowth: `${-LIMITS.lowestGrowth}%`
	};
}

/** The facts for the rules the page runs on. */
export const FACTS: Facts = factsFrom();
