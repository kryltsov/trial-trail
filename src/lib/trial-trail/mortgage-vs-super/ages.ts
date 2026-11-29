import { addMonths, monthsBetween, type YearMonth } from '../shared/calendar.js';

/**
 * Ages, from the visitor's month of birth (step 5k, the owner, 2026-11-10).
 *
 * A birthday counts from the first of its month, as if the visitor were born on the 1st. The
 * engine counts every date from the first of a month, so an age is a whole number of months:
 * someone born in October 1981 is 45 on 1 October 2026, and 60 on 1 October 2041.
 *
 * The law counts from the birthday itself: preservation age, 60, is reached on the 60th birthday
 * (SIS reg 6.01; the TTR book's TR-02 and TR-08), and 65 "as soon as the member reaches age 65"
 * (ATO, Transition to retirement income streams). Counting from the first of the month puts each
 * up to 30 days early, inside the same month.
 */

const MONTHS_IN_YEAR = 12;

/** The age on the first of `date`'s month, in months. Under zero when `date` is before the birth month. */
export function ageInMonths(birthMonth: YearMonth, date: YearMonth): number {
	return monthsBetween(birthMonth, date);
}

/** The month of the birthday at `age`, in whole years. */
export function birthdayMonth(birthMonth: YearMonth, age: number): YearMonth {
	return addMonths(birthMonth, age * MONTHS_IN_YEAR);
}

/** The age the run starts at, in months: on the first of the start month. */
export function startAgeMonths(inputs: { birthMonth: YearMonth; today: YearMonth }): number {
	return ageInMonths(inputs.birthMonth, inputs.today);
}

