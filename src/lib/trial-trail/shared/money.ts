/**
 * Today's dollars, and the one rounding the engine does to its own figures.
 */

const MONTHS_IN_YEAR = 12;

/**
 * Round a dollar amount to the cent. Done once, on the figures in a result, never inside a run.
 * It is also what keeps a result the same on every browser: a twelfth root can differ in its last
 * binary digit between JavaScript engines, and the cent absorbs that.
 */
export function toCents(amount: number): number {
	const rounded = Math.round(amount * 100) / 100;
	// Never hand back a negative zero.
	return rounded === 0 ? 0 : rounded;
}

/** Round a rate or a share to six decimal places. */
export function toSixPlaces(value: number): number {
	const rounded = Math.round(value * 1_000_000) / 1_000_000;
	return rounded === 0 ? 0 : rounded;
}

/** `base` multiplied by itself a whole number of times. Exact arithmetic, the same everywhere. */
export function wholePower(base: number, times: number): number {
	let result = 1;
	for (let n = 0; n < times; n++) result *= base;
	return result;
}

export interface TodaysDollarsAt {
	/** Months from the start of the run to the date of the amount. */
	monthsFromStart: number;
	/** Months from the start of the run to the assumed retirement age, where r gives way to s. */
	monthsToSwitch: number;
	/** r: the yearly rate for the years up to the assumed retirement age. */
	wageGrowth: number;
	/** s: the yearly rate for the years after it. */
	priceGrowth: number;
}

/**
 * An amount at a future date, in today's dollars: the "present value" of ASIC Instrument 2022/603,
 * section 4.
 *
 * Up to the assumed retirement age the amount is divided by (1 + r) for each year. After it, the
 * years to that age are divided by (1 + r) and the years after it by (1 + s). A part year is
 * months / 12, used as the power.
 */
export function todaysDollars(amount: number, at: TodaysDollarsAt): number {
	const toSwitch = Math.min(at.monthsFromStart, at.monthsToSwitch) / MONTHS_IN_YEAR;
	const afterSwitch = Math.max(0, at.monthsFromStart - at.monthsToSwitch) / MONTHS_IN_YEAR;
	return amount / (Math.pow(1 + at.wageGrowth, toSwitch) * Math.pow(1 + at.priceGrowth, afterSwitch));
}
