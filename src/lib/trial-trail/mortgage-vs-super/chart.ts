import type { Rules } from '../rules/types.js';
import { monthsBetween, type YearMonth } from '../shared/calendar.js';
import { todaysDollars, toCents } from '../shared/money.js';
import { lowIncomeSuperOffset } from '../tax/low-income-super-offset.js';
import { payCost } from '../tax/pay-cost.js';
import { paysInYear } from '../tax/withholding.js';
import { birthdayMonth } from './ages.js';
import type { CheckedInputs } from './check-inputs.js';
import { extraSuperCoversLoanAt, firstYear, planRun, runLoans, runSuper, startsAfterRulesYear, yearsWithin, type LoansRun, type RunPlan, type SuperMonth } from './trails.js';
import { superPaysLoan } from './super-pays-loan.js';
import type { ChartMark, ChartRun, Flag, Money, SuperPaysLoan, TakeHomeChange, YearRow } from './types.js';
import type { YearFigures } from './yearly.js';

/**
 * The simple version's chart run (the design log, "Engine changes"):
 * both trails from today to the loan's own end (C), with the run's own sums (`trails.ts`). The extra
 * amount stops after the goal month (B) in both trails. Today's dollars switch at the instrument's
 * "assumed retirement age": the visitor's retirement age, or 67 when none is entered.
 *
 * Since step 4 (the target age gone, 2026-11-19) it is the engine's only run. The year rows, the
 * year flags, the pay change and the low income super tax offset's sum moved here from the old
 * run's `result.ts`, unchanged: this is where the sums are rounded to the cent once, and flagged.
 */

const MONTHS_IN_YEAR = 12;
/** Two amounts closer than this are the same to the cent. */
const HALF_A_CENT = 0.005;

/**
 * The age today's dollars switch at: the "assumed retirement age" of ASIC Instrument 2022/603,
 * section 4. With a retirement age entered, the greater of it and the preservation age (paragraph
 * (a); the input check refuses one under it anyway). With none, the rules' 67 (paragraph
 * (b)(ii)(A)): the tool never asks whether a pension is already paying, so (b)(i) does not apply.
 * Paragraph (b)(ii)(B), a person already 67 or over, cannot arise: the input checks refuse anyone 60
 * or over in the start month.
 */
export function assumedRetirementAge(retirementAge: number | null, rules: Rules): number {
	return retirementAge === null ? rules.assumedRetirementAge.value : Math.max(retirementAge, rules.preservationAge.value);
}

function yearRows(plan: RunPlan): YearRow[] {
	return plan.years.map((year) => ({
		financialYear: year.financialYear,
		months: year.months,
		extraMonths: year.extraMonths,
		salary: toCents(year.salary),
		cap: year.cap,
		employerCeiling: year.employerCeiling,
		employerContribution: toCents(year.employerContribution),
		existingSacrifice: toCents(year.existingSacrifice),
		room: toCents(year.room),
		extraAsked: toCents(year.extraAsked),
		extraUsed: toCents(year.extraUsed),
		offsetDeposit: toCents(year.offsetDeposit),
		superContribution: toCents(year.superContribution)
	}));
}

/**
 * The low income super tax offset the extra amount would have added in the super trail in a year.
 * The offset is on the whole year's contributions: the employer's and the existing sacrifice, which
 * are in both trails, and the extra amount for the months it was added in. What those in both
 * trails already earn is the same in both, so only the difference is the super trail's.
 */
function superOffsetNotCounted(year: YearFigures, rules: Rules): number {
	const inBoth = year.employerContribution + year.existingSacrifice;
	const extraAdded = (year.extraUsed * year.extraMonths) / MONTHS_IN_YEAR;
	return lowIncomeSuperOffset(year.salary, inBoth + extraAdded, year.financialYear, rules) - lowIncomeSuperOffset(year.salary, inBoth, year.financialYear, rules);
}

/**
 * The flags a run's yearly figures raise, each with the first year it applies to. Only the years
 * the extra amount is added in are looked at, up to and including B's: a year wholly after B adds
 * nothing to either trail.
 */
function yearFlags(plan: RunPlan, extraMonths: number, rules: Rules): Flag[] {
	const flags: Flag[] = [];
	const years = yearsWithin(plan, extraMonths);
	const first = years[0];
	if (first.extraAsked > 0 && first.room < HALF_A_CENT) flags.push({ code: 'NO_CAP_ROOM', financialYear: first.financialYear });

	const flagFirst = (code: Flag['code'], test: Parameters<typeof firstYear>[1]) => {
		const financialYear = firstYear(years, test);
		if (financialYear !== undefined) flags.push({ code, financialYear });
	};
	// An amount that is no longer added cannot be cut: a year after the goal month is not flagged.
	flagFirst('CAP_REACHED', (year) => year.extraMonths > 0 && year.extraUsed < year.extraAsked - HALF_A_CENT);
	flagFirst('EXISTING_OVER_CAP', (year) => year.employerContribution + year.existingSacrifice > year.cap + HALF_A_CENT);
	flagFirst('EMPLOYER_CEILING', (year) => year.salary > year.employerCeiling);
	// Division 293 counts income plus concessional contributions. Sacrificed dollars move from the
	// first part to the second, so the sum is the salary plus the employer's contribution.
	flagFirst('DIVISION_293', (year) => year.salary + year.employerContribution > rules.division293Threshold.value);
	// Flagged, not counted (the owner, 2026-10-13). The flag carries its first year's amount.
	const offsetYear = years.find((year) => superOffsetNotCounted(year, rules) >= HALF_A_CENT);
	if (offsetYear) {
		flags.push({ code: 'LOW_INCOME_SUPER_OFFSET_NOT_COUNTED', financialYear: offsetYear.financialYear, amount: toCents(superOffsetNotCounted(offsetYear, rules)) });
	}
	flagFirst('LOW_INCOME_LEVY_NOT_MODELLED', (year) => year.lowestTaxablePay < rules.medicareLevyFullFrom.value);
	return flags;
}

/**
 * What the tested amount takes out of pay in the first year: per pay by the ATO's withholding
 * formulas (what the payslip shows), and over the year at year end (what it costs once the tax
 * return is in).
 */
function takeHomeChange(inputs: CheckedInputs, plan: RunPlan, rules: Rules): TakeHomeChange {
	const first = plan.years[0];
	const pays = paysInYear(inputs.pay.frequency, rules);
	// The same sum the page uses to work back from what the visitor could spare (`pay-cost.ts`).
	const perPay = payCost({ salary: inputs.salary, existingSacrificePerYear: first.existingSacrifice, sacrificePerYear: first.extraUsed, frequency: inputs.pay.frequency }, rules);
	return { perPay: toCents(perPay), perYearByWithholding: toCents(perPay * pays), perYearAtYearEnd: toCents(first.offsetDeposit) };
}

/**
 * Paying off the super trail's loan from super (`super-pays-loan.ts`), on the run's own figures: the
 * pension starts in the later of the 60th-birthday month and the month after A, with the super from
 * the extra amount at the end of the month before. Amounts are rounded to the cent and brought back
 * to today's dollars here, as every other figure is; a payment on the first of a month is worth what
 * it is worth at the end of the month before.
 */
function paysLoan(run: {
	inputs: CheckedInputs;
	plan: RunPlan;
	loans: LoansRun;
	supers: SuperMonth[];
	a: ChartMark | null;
	moneyAt: (row: number) => (amount: number) => Money;
	rules: Rules;
}): SuperPaysLoan {
	const { inputs, plan, loans, supers, a, moneyAt, rules } = run;
	if (a === null) return { kind: 'noA' };
	const sixty = monthsBetween(inputs.today, birthdayMonth(inputs.birthMonth, rules.preservationAge.value));
	const why = a.row + 1 > sixty ? 'afterA' : 'sixty';
	const start = Math.max(sixty, a.row + 1);
	// The loan is paid off by its own repayments (C, the run's last row) before the start. A run with
	// no C ends at 60 and lands here too; checked inputs always have a C (the years left are capped).
	if (start >= plan.months || loans.monthly[start - 1].superTrail.loan <= 0) return { kind: 'paidOffFirst' };

	const unrestrictedRow = monthsBetween(inputs.today, birthdayMonth(inputs.birthMonth, rules.unrestrictedAccessAge.value));
	const superAtStart = supers[start - 1].extra;
	const owedAtStart = loans.monthly[start - 1].superTrail.loan;
	const paid = superPaysLoan({
		start: plan.monthly[start].date,
		superAtStart,
		owedAtStart,
		contributions: plan.monthly.slice(start).map((month) => month.extraContribution),
		repayment: loans.repayment,
		loanRate: inputs.loanRate,
		superReturn: inputs.superReturn,
		share: rules.ttrMaximumDraw.value,
		monthsToUnrestricted: unrestrictedRow - start
	});
	// The repayments alone pay the loan off by C, and every payment only lowers it, so it is paid off
	// within the run.
	if (paid.paidOff === null) throw new Error("The super trail's loan was not paid off by C");
	const mark = (payment: { date: YearMonth; monthsAfterStart: number; amount: number }) => {
		const row = start + payment.monthsAfterStart;
		return { date: payment.date, row, amount: moneyAt(row - 1)(payment.amount) };
	};
	const atStart = moneyAt(start - 1);
	return {
		kind: 'paid',
		start: { date: plan.monthly[start].date, row: start, why, unrestricted: start >= unrestrictedRow },
		atStart: { super: atStart(superAtStart), owed: atStart(owedAtStart) },
		payments: paid.payments.map(mark),
		atUnrestricted: paid.atUnrestricted === null ? null : mark(paid.atUnrestricted),
		paidOff: { date: paid.paidOff.date, row: start + paid.paidOff.monthsAfterStart, by: paid.paidOff.by }
	};
}

/**
 * The chart run, from checked inputs and the month the loan ends on its own (`loanEndsOnItsOwn` in
 * `index.ts`). The run ends at C, also when C comes before 60 (the owner, 2026-11-17).
 */
export function buildChart(inputs: CheckedInputs, ends: YearMonth | null, rules: Rules): { flags: Flag[]; chart: ChartRun } {
	// The run's length: to C's month inclusive, so the last row is C's row.
	// C is null only for a loan not cleared within a hundred years. There is then no C to end at, so
	// the run ends at 60 (the start of the 60th-birthday month) rather than running a hundred years;
	// never less than one month.
	const months =
		ends === null
			? Math.max(1, monthsBetween(inputs.today, birthdayMonth(inputs.birthMonth, rules.preservationAge.value)))
			: monthsBetween(inputs.today, ends) + 1;

	const loans = runLoans(planRun(inputs, rules, months), inputs.loanBalance, inputs.loanYearsLeft, inputs.loanRate);
	// The plan as carried out: the extra amount is added in neither trail after the goal month.
	const plan = loans.plan;
	const supers = runSuper(plan, inputs.superReturn);

	const flags: Flag[] = [];
	if (inputs.salaryChosenFromBand) flags.push({ code: 'SALARY_BAND' });
	if (startsAfterRulesYear(inputs, rules)) flags.push({ code: 'RULES_OUT_OF_DATE' });
	flags.push(...yearFlags(plan, loans.extraMonths, rules));

	const age = assumedRetirementAge(inputs.retirementAge, rules);
	const switchDate = birthdayMonth(inputs.birthMonth, age);
	const toSwitch = monthsBetween(inputs.today, switchDate);
	// A month's figures are as they stand once its sums are done: the end of the month.
	const moneyAt = (row: number) => {
		const at = { monthsFromStart: row + 1, monthsToSwitch: toSwitch, wageGrowth: inputs.wageGrowth, priceGrowth: inputs.priceGrowth };
		return (amount: number): Money => ({ ofTheDay: toCents(amount), today: toCents(todaysDollars(amount, at)) });
	};
	const mark = (date: YearMonth | null): ChartMark | null => (date === null ? null : { date, row: monthsBetween(inputs.today, date) });

	const goal = mark(loans.goalAt);
	const a = mark(extraSuperCoversLoanAt(plan, loans, supers));
	return {
		flags,
		chart: {
			salary: {
				lowest: inputs.salaryLowest === null ? null : toCents(inputs.salaryLowest),
				highest: inputs.salaryHighest === null ? null : toCents(inputs.salaryHighest),
				used: toCents(inputs.salary)
			},
			repayment: toCents(loans.repayment),
			takeHomeChange: takeHomeChange(inputs, plan, rules),
			years: yearRows(plan),
			months: plan.monthly.map((planned, row) => {
				const money = moneyAt(row);
				const loan = loans.monthly[row];
				return {
					date: planned.date,
					superTrail: {
						tested: money(supers[row].extra),
						loan: money(loan.superTrail.loan),
						interest: toCents(loan.superTrail.interest),
						outOfPay: toCents(loan.superTrail.payment + planned.deposit)
					},
					offsetTrail: {
						offset: money(loan.offsetTrail.offset),
						loan: money(loan.offsetTrail.loan),
						interest: toCents(loan.offsetTrail.interest),
						outOfPay: toCents(loan.offsetTrail.payment + loan.offsetTrail.setAside + planned.deposit)
					}
				};
			}),
			superCoversLoan: a,
			goal: goal === null ? null : { ...goal, offsetCoversLoan: loans.offsetCoversLoanAt !== null },
			loanEnds: mark(ends),
			assumedRetirementAge: { age, date: switchDate },
			superPaysLoan: paysLoan({ inputs, plan, loans, supers, a, moneyAt, rules })
		}
	};
}
