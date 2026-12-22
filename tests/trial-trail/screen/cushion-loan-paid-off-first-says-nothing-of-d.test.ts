import { describe, it, expect } from 'vitest';
import { onScreen, PAID_OFF_WITH_CUSHION } from '../lib/cushion-screen.js';

/**
 * The loan is paid off by its own repayments before the offset or the super reaches it: nothing is owed
 * at B, so there is no point D and no line saying there is none, as with point A.
 */
describe('The loan paid off by its repayments first, with a cushion', () => {
	it('no D and no "No point D"', () => {
		const { ids, model } = onScreen(PAID_OFF_WITH_CUSHION);
		expect(ids).toEqual(['bPaidOff', 'cushionFull', 'atB', 'C']);
		expect(model.markers.map((marker) => marker.letter)).toEqual(['B', 'C']);
	});
});
