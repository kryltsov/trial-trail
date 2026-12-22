import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { superAccessWords } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * Point D before 60: its line ends with the access rule point A's line uses, word for word. The third
 * example with a $100,000 cushion reaches D at 58 and 2 months.
 */
describe('Point D before 60', () => {
	it("ends with the access rules' own sentence", () => {
		const { line } = onScreen(exampleWith(3, { cushion: 100_000 }));
		expect(line('D')).toBe(
			'Point \u25CF D, November 2039, at 58 and 2 months: the money in the offset, $61,979, and the super from the extra amount, $88,411, together reach what the cushion trail still owes, $148,543. The loan is not paid off yet: paying it off then would use the cushion as well as the super, and leave $1,847. Before 60, super generally cannot be used on the loan.'
		);
		expect(line('D')!.endsWith(superAccessWords(FACTS).items[0])).toBe(true);
	});
});
