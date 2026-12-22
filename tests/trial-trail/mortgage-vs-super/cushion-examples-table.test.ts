import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';

/**
 * The four examples with a range of cushions: the month each fills and the goal month, in the engine and
 * in the separate arithmetic. The figures in between are checked month by month.
 */
const TABLE: [example: number, cushion: number, full: string, goal: string][] = [
	[1, 20_000, '2029-7', '2042-2'],
	[1, 50_000, '2033-4', '2042-8'],
	[1, 100_000, '2038-10', '2043-3'],
	[2, 20_000, '2028-3', '2029-9'],
	[3, 50_000, '2030-8', '2040-2'],
	[3, 100_000, '2033-12', '2039-11'],
	[4, 50_000, '2038-11', '2046-3'],
	[4, 100_000, 'never', '2046-10']
];

describe('The four examples with a cushion', () => {
	it.each(TABLE)('example %i with $%i: full %s, goal month %s', (example, cushion, full, goal) => {
		const given = { ...FOUR_EXAMPLES[example - 1], cushion };
		const trail = cushionOf(charted(given));
		const said = (mark: { date: { year: number; month: number } } | null) => (mark === null ? 'never' : `${mark.date.year}-${mark.date.month}`);
		expect(said(trail.cushionFull)).toBe(full);
		expect(said(trail.goal)).toBe(goal);
		expectWorked(trail, workOut(given, EXAMPLE_SALARY, cushion));
	});
});
