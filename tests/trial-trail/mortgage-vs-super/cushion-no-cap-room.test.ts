import { describe, it, expect } from 'vitest';
import { inputs, run } from '../lib/inputs.js';
import { cushionOf, expectWorked, workOut } from '../lib/cushion.js';

/**
 * No room under the cap: at $80,000 the employer's 12% is $9,600, and $22,900 is already sacrificed,
 * which is the whole $32,500. The $4,000 asked for is added in no trail, although a cushion would
 * take it: all three trails test the same amount.
 */
describe('A cushion with no room under the cap', () => {
	const over = { existingSacrificePerYear: 22_900, cushion: 20_000 };
	const { chart, flags } = run(over);
	const trail = cushionOf(chart);

	it('is flagged as before, and the cushion never fills', () => {
		expect(flags.map((flag) => flag.code)).toContain('NO_CAP_ROOM');
		expect(trail.cushionFull).toBeNull();
		expect(trail.goal).toBeNull();
		expect(trail.superPaysLoan).toEqual({ kind: 'noGoal' });
	});

	it('nothing goes to the offset or to super', () => {
		expect(trail.months.every((month) => month.offset.ofTheDay === 0 && month.tested.ofTheDay === 0)).toBe(true);
		expectWorked(trail, workOut(inputs(over), 80_000, 20_000));
	});
});
