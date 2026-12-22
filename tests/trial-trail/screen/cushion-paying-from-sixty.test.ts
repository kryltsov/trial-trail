import { describe, it, expect } from 'vitest';
import { byHand, dDrawnIn, paying, PAYING, startAt } from '../lib/cushion-paying.js';

/**
 * The third example with $50,000: point D is on the chart before 60, so the TTR payments start in the
 * month of the 60th birthday.
 */
describe('Paying off the cushion trail from 60, with point D on the chart', () => {
	const part = paying(PAYING.fromSixty);

	it('point D, then the start at 60', () => {
		expect(part.point).toBe(dDrawnIn('February 2040'));
		expect(part.opening).toBe(startAt('October 2041', 'the month you turn 60'));
	});

	it('the payments and how it ends, which agree with the separate arithmetic', () => {
		expect(part.payments).toEqual(['October 2041: $13,892', 'July 2042: $12,440', 'July 2043: $11,120', 'July 2044: $101, what was still owed beyond the money in the offset']);
		expect(part.after[0]).toBe('These 4 TTR payments bring what is owed down to what the offset holds in July 2044, at 62 and 10 months. The loan could then be paid off with $26,236 from the cushion.');
		expect(byHand(PAYING.fromSixty)).toEqual({ payments: ['$13,892', '$12,440', '$11,120', '$101'], at65: null, fromOffset: '$26,236' });
	});
});
