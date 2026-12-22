import { describe, it, expect } from 'vitest';
import { cushionPayingOffWords, payingOffWords } from '$lib/trial-trail/mortgage-vs-super/screen/paying-off.js';
import { charted } from '../lib/chart.js';
import { exampleWith } from '../lib/cushion-screen.js';

/**
 * The cushion trail has a part on paying off its loan only when the chart draws it. A cushion never full,
 * or full only in the month of point B, a blank one, one of $0, and a run with nothing followed have none.
 * The super trail's part is the same with a cushion or without.
 */
describe('No part on paying off the cushion trail loan', () => {
	it.each([
		['never full by B', exampleWith(4, { cushion: 100_000 })],
		["full in B's own month", exampleWith(1, { cushion: 150_000 })],
		['blank', exampleWith(1, {})],
		['at $0', exampleWith(1, { cushion: 0 })],
		['nothing followed', exampleWith(1, { extraPerYear: 0, cushion: 20_000 })]
	])('%s', (_name, inputs) => {
		expect(cushionPayingOffWords(charted(inputs), inputs)).toBeNull();
	});

	it.each([1, 2, 3, 4] as const)("example %i: the super trail's part keeps every word with a cushion", (n) => {
		const plain = exampleWith(n, {});
		const withOne = exampleWith(n, { cushion: 20_000 });
		expect(payingOffWords(charted(withOne), withOne)).toEqual(payingOffWords(charted(plain), plain));
	});
});
