import { describe, it, expect } from 'vitest';
import { payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { charted } from '../lib/chart.js';
import { exampleWith } from '../lib/cushion-screen.js';

/**
 * "What it takes out of your pay" for the first example with $50,000: which of the two ways the cushion
 * trail follows before its cushion is full and after, and the two sentences that spoke of two trails.
 * Every figure is as it is with no cushion.
 */
describe('What it takes out of your pay, with the cushion trail drawn', () => {
	it('the five sentences', () => {
		const inputs = exampleWith(1, { cushion: 50_000 });
		expect(payChange(charted(inputs), inputs)).toEqual([
			'From each $1,000 of the extra amount this year, $850 reaches super and $680 reaches the offset.',
			'Until the cushion is full, in April 2033, the cushion trail puts the extra amount in the offset, as the offset trail does. From then on it puts it into super, as the super trail does.',
			"In the super trail, $10,000 a year before tax takes $569.33 out of each monthly pay, by the ATO's withholding formulas. Over a year that is $6,832.",
			'Worked out at year end, the cost is $6,800 a year. The offset trail puts that same $6,800 into the offset, $566.67 a month, so all three trails cost the same. The $32 between the two figures is settled in the tax return.',
			'Your minimum loan repayment is $3,040.65 a month, the same in all three trails.'
		]);
	});
});
