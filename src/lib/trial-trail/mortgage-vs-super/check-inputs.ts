import type { Rules } from '../rules/types.js';
import { monthsBetween } from '../shared/calendar.js';
import { ageInMonths } from './ages.js';
import { salaryFromTakeHome } from '../tax/salary-from-take-home.js';
import type { AsEntered, MortgageVsSuperInputs, Problem } from './types.js';

/**
 * Check what the visitor has set, before any sum. The engine applies no value the visitor has not
 * set: a blank field stops the run with a code. Nothing here is wording.
 */

/** The limits of what the engine will run. They bound the sums; they are not rules of law. */
const YOUNGEST_AGE = 18;
const MONTHS_IN_YEAR = 12;
const OLDEST_RETIREMENT_AGE = 100;
const LONGEST_LOAN_YEARS = 50;
const HIGHEST_RATE = 1;
const LOWEST_SUPER_RETURN = -0.9;
const LOWEST_GROWTH = -0.5;

/**
 * The inputs, complete, with the salary the run uses. The retirement age is the visitor's, or null
 * when left blank: today's dollars then switch at the rules' assumed retirement age, 67. The cushion is
 * null when left blank or 0: there is then no third trail.
 */
export interface CheckedInputs extends Omit<MortgageVsSuperInputs, 'retirementAge' | 'cushion'> {
	retirementAge: number | null;
	cushion: number | null;
	/** The salary a year before tax the run uses: the visitor's, or the lowest that matches. */
	salary: number;
	/** The lowest and highest salaries that give the take-home pay. Null when none does. */
	salaryLowest: number | null;
	salaryHighest: number | null;
	/** True when the engine chose from more than one matching salary. */
	salaryChosenFromBand: boolean;
}

/** What a run's months are laid out from. */
export type RunInputs = CheckedInputs;

export type Checked = { ok: true; inputs: CheckedInputs } | { ok: false; problems: Problem[] };

function isNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

function isBlank(value: unknown): boolean {
	return value === undefined || value === null || (typeof value === 'number' && Number.isNaN(value));
}

export function checkInputs(entered: AsEntered<MortgageVsSuperInputs>, rules: Rules): Checked {
	const problems: Problem[] = [];
	const missing = (field: string) => problems.push({ code: 'INPUT_MISSING', field });
	const outOfRange = (field: string) => problems.push({ code: 'INPUT_OUT_OF_RANGE', field });

	/** A plain number: blank is missing, anything outside `fits` is out of range. */
	const number = (field: keyof MortgageVsSuperInputs, fits: (value: number) => boolean) => {
		const value = entered[field];
		if (isBlank(value)) missing(field);
		else if (!isNumber(value) || !fits(value)) outOfRange(field);
	};

	const today = entered.today;
	if (isBlank(today) || isBlank(today?.year) || isBlank(today?.month)) missing('today');
	else if (!Number.isInteger(today!.year) || !Number.isInteger(today!.month) || today!.month < 1 || today!.month > 12) outOfRange('today');
	else if (monthsBetween(rules.startsOn, today!) < 0) problems.push({ code: 'START_BEFORE_RULES', field: 'today' });

	// Take-home pay may be left out when a salary is given. How often pay arrives may not.
	const pay = entered.pay;
	const salaryGiven = !isBlank(entered.salaryBeforeTax);
	if (isBlank(pay) || isBlank(pay?.frequency) || (!salaryGiven && isBlank(pay?.takeHome))) missing('pay');
	else if (!(pay!.frequency in rules.paysPerYear.value) || (!isBlank(pay!.takeHome) && (!isNumber(pay!.takeHome) || pay!.takeHome <= 0))) outOfRange('pay');

	const preservationAge = rules.preservationAge.value;
	// The month of birth (step 5k). A birthday counts from the first of its month, so the age this
	// month is the months since the birth month. One code for all three ways out of range: born
	// after this month, under the youngest age, or reaching the age super can be reached this month
	// or before. The screen tells them apart from the two months.
	const born = entered.birthMonth;
	const todayFits = !problems.some((problem) => problem.field === 'today');
	if (isBlank(born) || isBlank(born?.year) || isBlank(born?.month)) missing('birthMonth');
	else if (!Number.isInteger(born!.year) || !Number.isInteger(born!.month) || born!.month < 1 || born!.month > 12) outOfRange('birthMonth');
	else if (todayFits) {
		const age = ageInMonths(born!, today!);
		if (age < 0 || age < YOUNGEST_AGE * MONTHS_IN_YEAR || age >= preservationAge * MONTHS_IN_YEAR) outOfRange('birthMonth');
	}
	number('existingSacrificePerYear', (amount) => amount >= 0);
	number('loanBalance', (amount) => amount > 0);
	number('loanYearsLeft', (years) => years > 0 && years <= LONGEST_LOAN_YEARS);
	number('extraPerYear', (amount) => amount >= 0);
	number('loanRate', (rate) => rate >= 0 && rate <= HIGHEST_RATE);
	number('wageGrowth', (rate) => rate > LOWEST_GROWTH && rate <= HIGHEST_RATE);
	number('superReturn', (rate) => rate > LOWEST_SUPER_RETURN && rate <= HIGHEST_RATE);
	number('priceGrowth', (rate) => rate > LOWEST_GROWTH && rate <= HIGHEST_RATE);

	// The retirement age may stay blank (step 4 of the simple version, the owner, 2026-11-19): 67 is
	// used then. One that is set is the visitor's, and is never under the preservation age.
	const retirementAge = entered.retirementAge;
	if (!isBlank(retirementAge) && (!isNumber(retirementAge) || retirementAge < preservationAge || retirementAge > OLDEST_RETIREMENT_AGE)) outOfRange('retirementAge');

	// The cushion may stay blank or be 0: there is then no third trail. It is never less than nothing.
	if (!isBlank(entered.cushion) && (!isNumber(entered.cushion) || entered.cushion < 0)) outOfRange('cushion');

	// The corrected salary may stay blank too.
	if (!isBlank(entered.salaryBeforeTax) && (!isNumber(entered.salaryBeforeTax) || entered.salaryBeforeTax <= 0)) outOfRange('salaryBeforeTax');

	if (problems.length > 0) return { ok: false, problems };

	const complete = entered as MortgageVsSuperInputs;
	const takeHome = complete.pay.takeHome;
	const workedBack = isNumber(takeHome)
		? salaryFromTakeHome({ takeHome, frequency: complete.pay.frequency, existingSacrificePerYear: complete.existingSacrificePerYear }, rules)
		: null;
	const corrected = isNumber(complete.salaryBeforeTax) ? complete.salaryBeforeTax : null;
	if (corrected === null && workedBack === null) return { ok: false, problems: [{ code: 'SALARY_NOT_FOUND', field: 'pay' }] };
	const salary = corrected ?? workedBack!.lowest;

	if (complete.existingSacrificePerYear >= salary) return { ok: false, problems: [{ code: 'INPUT_OUT_OF_RANGE', field: 'existingSacrificePerYear' }] };
	if (complete.existingSacrificePerYear + complete.extraPerYear >= salary) return { ok: false, problems: [{ code: 'INPUT_OUT_OF_RANGE', field: 'extraPerYear' }] };

	return {
		ok: true,
		inputs: {
			...complete,
			retirementAge: isNumber(complete.retirementAge) ? complete.retirementAge : null,
			cushion: isNumber(complete.cushion) && complete.cushion > 0 ? complete.cushion : null,
			salary,
			salaryLowest: workedBack?.lowest ?? null,
			salaryHighest: workedBack?.highest ?? null,
			salaryChosenFromBand: corrected === null && workedBack !== null && workedBack.matches.length > 1
		}
	};
}
