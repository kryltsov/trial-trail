/**
 * Months and financial years. The engine moves in whole calendar months and never reads the clock:
 * every date it works with is counted from a start month it is handed.
 */

export interface YearMonth {
	year: number;
	/** 1 is January, 12 is December. */
	month: number;
}

const MONTHS_IN_YEAR = 12;
const JULY = 7;

/** The month `months` after `start`. */
export function addMonths(start: YearMonth, months: number): YearMonth {
	const index = start.year * MONTHS_IN_YEAR + (start.month - 1) + months;
	return { year: Math.floor(index / MONTHS_IN_YEAR), month: (index % MONTHS_IN_YEAR) + 1 };
}

/** How many months `later` is after `earlier`. Negative when it is before. */
export function monthsBetween(earlier: YearMonth, later: YearMonth): number {
	return (later.year - earlier.year) * MONTHS_IN_YEAR + (later.month - earlier.month);
}

/** The first month of a financial year. */
export function isJuly(date: YearMonth): boolean {
	return date.month === JULY;
}

/**
 * The financial year a month falls in, named by the year it ends in: July 2026 to June 2027 is
 * 2027 (2026-27).
 */
export function financialYearOf(date: YearMonth): number {
	return date.month >= JULY ? date.year + 1 : date.year;
}
