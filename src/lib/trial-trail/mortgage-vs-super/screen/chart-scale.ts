/**
 * What a chart needs to be drawn in plain SVG: a straight-line scale, round ticks, and a path
 * through points.
 *
 * Written by hand, with no chart package (the plan, F36). Nothing here knows about money or
 * months: it is arithmetic on numbers and pixels.
 */

/** A function that takes a value between `from`'s two ends to a place between `to`'s two ends. */
export function linear(from: [number, number], to: [number, number]): (value: number) => number {
	const span = from[1] - from[0];
	// Two ends at the same value: everything sits at the start, and nothing is divided by zero.
	if (span === 0) return () => to[0];
	return (value) => to[0] + ((value - from[0]) / span) * (to[1] - to[0]);
}

/** The value at a place: the scale above, read backwards. */
export function inverse(from: [number, number], to: [number, number]): (place: number) => number {
	return linear(to, from);
}

/** The steps a tick may move in: 1, 2, 2.5 or 5, times a power of ten. */
const STEPS = [1, 2, 2.5, 5];

/**
 * Round ticks from zero up to the first one at or above `highest`, with no more than `most` gaps
 * between them. Each tick is a whole number, so an axis in dollars never shows a rounded figure.
 */
export function roundTicks(highest: number, most: number): number[] {
	const top = Math.max(highest, 0);
	if (top === 0) return [0, 1];
	let step = 1;
	search: for (let power = 0; power < 15; power++) {
		for (const multiple of STEPS) {
			const candidate = multiple * Math.pow(10, power);
			if (!Number.isInteger(candidate)) continue;
			if (Math.ceil(top / candidate) <= most) {
				step = candidate;
				break search;
			}
		}
	}
	const ticks: number[] = [];
	for (let n = 0; n <= Math.max(1, Math.ceil(top / step)); n++) ticks.push(n * step);
	return ticks;
}

/**
 * Ticks for an axis of age, for a run of `months` months that starts at an age of `startMonths`
 * months (step 5k: an age is a whole number of months, from the month of birth): whole ages, six
 * at most. `index` is the months from the start to that birthday.
 */
export function ageTicks(months: number, startMonths: number): { index: number; age: number }[] {
	const years = months / 12;
	const step = years <= 6 ? 1 : years <= 12 ? 2 : years <= 30 ? 5 : 10;
	const ticks: { index: number; age: number }[] = [];
	for (let age = Math.ceil(startMonths / (step * 12)) * step; age * 12 - startMonths <= months; age += step) {
		ticks.push({ index: age * 12 - startMonths, age });
	}
	return ticks;
}

/** A number as it is written in a path: no more than two decimal places, and no trailing zeros. */
function place(value: number): string {
	return `${Math.round(value * 100) / 100}`;
}

/** The SVG path that runs through the points in order, in straight lines. */
export function pathThrough(points: [number, number][]): string {
	return points.map(([x, y], n) => `${n === 0 ? 'M' : 'L'}${place(x)},${place(y)}`).join('');
}
