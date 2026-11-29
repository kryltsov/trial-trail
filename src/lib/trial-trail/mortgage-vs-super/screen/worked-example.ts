import { RULES_2026_27 } from '../../rules/2026-27.js';
import type { Rules } from '../../rules/types.js';
import { runChart } from '../index.js';
import { LOAN_RATE_PRESETS, PRICE_GROWTH_PRESET, SUPER_RETURN_PRESETS, WAGE_GROWTH_PRESET } from '../presets.js';
import type { MortgageVsSuperInputs, PayFrequency, YearMonth } from '../types.js';

/**
 * The one example "How this calculator works" carries through the sums.
 *
 * Its figures are not typed into the text. They are produced here by running the example through
 * the engine (`runChart`), so the words cannot drift from the sums. The start month is fixed: the example is
 * the same whenever the page is opened. `worked-example-equals-engine.test.ts` pins every figure.
 */
/** The example starts from a take-home pay, so its take-home pay is always there. */
export type ExampleInputs = MortgageVsSuperInputs & { pay: { takeHome: number; frequency: PayFrequency } };

export const WORKED_EXAMPLE: ExampleInputs = {
	today: { year: 2026, month: 10 },
	birthMonth: { year: 1981, month: 10 },
	pay: { takeHome: 6452.33, frequency: 'monthly' },
	existingSacrificePerYear: 0,
	loanBalance: 500_000,
	loanYearsLeft: 25,
	extraPerYear: 10_000,
	loanRate: LOAN_RATE_PRESETS.baseline.value,
	superReturn: SUPER_RETURN_PRESETS.baseline.value,
	wageGrowth: WAGE_GROWTH_PRESET.value,
	priceGrowth: PRICE_GROWTH_PRESET.value
};

/** The example's figures. Dollar amounts are dollars of the day. */
export interface WorkedFigures {
	inputs: ExampleInputs;
	salary: { lowest: number; highest: number; used: number };
	repayment: number;
	firstYear: {
		financialYear: number;
		cap: number;
		employer: number;
		room: number;
		tested: number;
		intoSuper: number;
		intoOffset: number;
		taxOnAmount: number;
	};
	secondYear: { financialYear: number; asked: number };
	/**
	 * What the extra amount takes out of each pay in the first year, by the ATO's withholding
	 * formulas: the figure a visitor would spare. And over the year, by withholding and at year end.
	 */
	spare: { perPay: number; frequency: PayFrequency; byWithholding: number; atYearEnd: number };
	firstMonth: { date: YearMonth; interest: number; owed: number };
	secondMonth: { date: YearMonth; superInterest: number; offsetInterest: number };
	/** The months of the run: from the start to C. */
	months: number;
	/** B: the month the money in the offset reaches what the offset trail still owes. */
	b: YearMonth;
	/** C: the month the loan is paid off by its normal repayments alone. */
	c: YearMonth;
	/**
	 * Paying off the super trail's loan from super (step 17 of the simple version): the month the
	 * pension starts (60), the super from the extra amount and what is owed just before it, in
	 * dollars of the day; the first payment, in dollars of its day and in today's dollars; how many
	 * TTR payments there are, and the month the repayments then pay off the rest.
	 */
	payingOff: { start: YearMonth; superAtStart: number; owedAtStart: number; first: { ofTheDay: number; today: number }; count: number; paidOff: YearMonth };
}

let cached: WorkedFigures | undefined;

/**
 * The example's figures for the rules the page runs on, worked out once. "How this calculator
 * works" and the extra amount's two drawers quote them.
 */
export function theWorkedExample(): WorkedFigures {
	cached ??= workedExample();
	return cached;
}

export function workedExample(rules: Rules = RULES_2026_27): WorkedFigures {
	const inputs = WORKED_EXAMPLE;
	const outcome = runChart(inputs, rules);
	if (!outcome.ok) throw new Error(`The worked example was refused: ${outcome.problems.map((problem) => problem.code).join(', ')}`);
	const chart = outcome.chart;
	const [first, second] = chart.years;
	// The example's offset reaches the loan before the loan ends on its own (`worked-example-equals-engine`).
	if (chart.goal === null || !chart.goal.offsetCoversLoan || chart.loanEnds === null) throw new Error('The worked example no longer has a B and a C');
	// "How this calculator works" tells the example's payments as a pension that starts at 60 and is
	// paid off by the repayments after its last TTR payment, before 65 (`worked-example-equals-engine`).
	const pays = chart.superPaysLoan;
	if (pays.kind !== 'paid' || pays.start.why !== 'sixty' || pays.atUnrestricted !== null || pays.paidOff.by !== 'repayments') throw new Error('The worked example no longer pays its loan off from super as the words tell it');

	return {
		inputs,
		salary: { lowest: chart.salary.lowest ?? chart.salary.used, highest: chart.salary.highest ?? chart.salary.used, used: chart.salary.used },
		repayment: chart.repayment,
		firstYear: {
			financialYear: first.financialYear,
			cap: first.cap,
			employer: first.employerContribution,
			room: first.room,
			tested: first.extraUsed,
			intoSuper: first.superContribution,
			intoOffset: first.offsetDeposit,
			taxOnAmount: first.extraUsed - first.offsetDeposit
		},
		secondYear: { financialYear: second.financialYear, asked: second.extraAsked },
		spare: {
			perPay: chart.takeHomeChange.perPay,
			frequency: inputs.pay.frequency,
			byWithholding: chart.takeHomeChange.perYearByWithholding,
			atYearEnd: chart.takeHomeChange.perYearAtYearEnd
		},
		firstMonth: { date: chart.months[0].date, interest: chart.months[0].superTrail.interest, owed: chart.months[0].superTrail.loan.ofTheDay },
		secondMonth: { date: chart.months[1].date, superInterest: chart.months[1].superTrail.interest, offsetInterest: chart.months[1].offsetTrail.interest },
		months: chart.months.length,
		b: chart.goal.date,
		c: chart.loanEnds.date,
		payingOff: {
			start: pays.start.date,
			superAtStart: pays.atStart.super.ofTheDay,
			owedAtStart: pays.atStart.owed.ofTheDay,
			first: pays.payments[0].amount,
			count: pays.payments.length,
			paidOff: pays.paidOff.date
		}
	};
}
