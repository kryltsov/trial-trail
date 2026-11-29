import type { YearMonth } from '../types.js';

/**
 * How the screen writes a figure: $167,016, $569.33, 5.4%, October 2041, 2027-28.
 *
 * Written out by hand and not left to the browser's own number formatting, so the same figure
 * reads the same on every device and in the tests.
 */

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A whole number with commas: 1077292 is 1,077,292. Halves round away from zero. */
export function wholeNumber(value: number): string {
	const rounded = Math.round(Math.abs(value));
	const digits = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	return value < 0 && rounded !== 0 ? `-${digits}` : digits;
}

/** Whole dollars: $167,016. An amount under zero is -$1,234. */
export function dollars(amount: number): string {
	const digits = wholeNumber(Math.abs(amount));
	return amount < 0 && digits !== '0' ? `-$${digits}` : `$${digits}`;
}

/** Dollars and cents: $569.33. */
export function dollarsAndCents(amount: number): string {
	const cents = Math.round(Math.abs(amount) * 100);
	const text = `$${wholeNumber(Math.floor(cents / 100))}.${String(cents % 100).padStart(2, '0')}`;
	return amount < 0 && cents !== 0 ? `-${text}` : text;
}

/** Whole dollars when there are no cents, dollars and cents when there are: $3,200 and $2.55. */
export function dollarsExact(amount: number): string {
	return Math.round(amount * 100) % 100 === 0 ? dollars(amount) : dollarsAndCents(amount);
}

/** A number to a fixed count of decimal places, with no sign for a figure that rounds to nil. */
export function fixed(value: number, places: number): string {
	const text = value.toFixed(places);
	return Number(text) === 0 ? (0).toFixed(places) : text;
}

/** A rate held as a fraction of one, as a percentage: 0.054 is 5.4%. */
export function percent(rate: number, places = 1): string {
	return `${fixed(rate * 100, places)}%`;
}

/**
 * A figure in thousandths of one per cent, written with the decimal places it needs and no more:
 * one, two or three. 5400 is 5.4, 5000 is 5.0, 5250 is 5.25, 5255 is 5.255.
 */
function placesNeeded(thousandths: number): string {
	const places = thousandths % 100 === 0 ? 1 : thousandths % 10 === 0 ? 2 : 3;
	return fixed(thousandths / 1000, places);
}

/**
 * A figure in per cent as the visitor typed it: 5.4, 5.25, 5.255. Three decimal places is all the
 * sums keep (`asRate`), so a figure typed with more is written as the sums use it: 5.2555 is 5.256.
 */
export function typedFigure(asPercent: number): string {
	return placesNeeded(Math.round(asPercent * 1000));
}

/**
 * A rate the visitor set, held as a fraction of one, written as they typed it: 0.054 is 5.4%,
 * 0.0525 is 5.25%. Every sentence that quotes one of the visitor's rates uses this, so the page
 * never shows a rate rounded from the one typed (the plan, F52).
 */
export function percentTyped(rate: number): string {
	return `${placesNeeded(Math.round(rate * 100_000))}%`;
}

/** A rate with no decimal places it does not need: 0.12 is 12%, 0.037 is 3.7%. */
export function percentPlain(rate: number): string {
	const asPercent = Math.round(rate * 100_000) / 1000;
	return `${asPercent}%`;
}

/** October. */
export function monthName(date: YearMonth): string {
	return MONTH_NAMES[date.month - 1];
}

/** October 2041. */
export function monthYear(date: YearMonth): string {
	return `${MONTH_NAMES[date.month - 1]} ${date.year}`;
}

/**
 * Oct 2041: the month's first three letters. Only the explainer's table of the two examples uses it
 * (step 5h, the owner, 2026-11-09), in its "Compared" row, so its cells fit a phone.
 */
export function monthShortYear(date: YearMonth): string {
	return `${MONTH_NAMES[date.month - 1].slice(0, 3)} ${date.year}`;
}

/** A financial year, named by the year it ends in: 2028 is 2027-28. */
export function financialYear(endsIn: number): string {
	return `${endsIn - 1}-${String(endsIn % 100).padStart(2, '0')}`;
}

/** A day held as YYYY-MM-DD, written out: 2026-10-11 is 11 October 2026. */
export function longDate(day: string): string {
	const [year, month, date] = day.split('-').map(Number);
	return `${date} ${MONTH_NAMES[month - 1]} ${year}`;
}
