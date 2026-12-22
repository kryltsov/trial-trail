import { describe, it, expect } from 'vitest';
import { HEADING, paying, PAYING, TODAYS } from '../lib/cushion-paying.js';

/**
 * The offset alone covers what is owed in the goal month itself. There the loan could be paid off, so the
 * part does not say that point D is not that month; it names the month as point D when the chart has it.
 */
describe('The offset alone covers the cushion trail loan in the goal month', () => {
	it('with point D on the chart', () => {
		expect(paying(PAYING.offsetAtD)).toEqual({
			heading: HEADING,
			point: null,
			opening:
				'The money in the offset, $1,799, reaches what the cushion trail still owes, $1,473, in August 2029 (point \u25CF D), at 47 and 11 months, without any super. The loan could be paid off that month with $1,473 from the cushion, so no payment from super is worked out.',
			payments: [],
			after: [TODAYS]
		});
	});

	it('after point B, with no point D on the chart', () => {
		const part = paying(PAYING.offsetAtUndrawnD);
		expect(part.point).toBeNull();
		expect(part.opening).toBe(
			'The money in the offset, $164, reaches what the cushion trail still owes, $162, in May 2038, at 63 and 8 months, without any super. The loan could be paid off that month with $162 from the cushion, so no payment from super is worked out.'
		);
	});
});
