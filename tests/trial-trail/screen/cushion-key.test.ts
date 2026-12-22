import { describe, it, expect } from 'vitest';
import { simpleChartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * The key with the third trail drawn: one row for each trail, the three written the same way, each with
 * its solid and its broken sample, then one line on what solid and broken mean.
 */
describe('The key with three trails', () => {
	it('three rows and a line, in place of the four entries', () => {
		const words = simpleChartWords(onScreen(exampleWith(1, { cushion: 50_000 })).model, null);
		expect(words.key).toEqual([]);
		expect(words.trails).toEqual({
			rows: [
				{ trail: 'super', patterns: ['solid', 'dashes'], label: 'Super trail: into super' },
				{ trail: 'offset', patterns: ['solid', 'dots'], label: 'Offset trail: into the offset' },
				{ trail: 'cushion', patterns: ['solid', 'dashdots'], label: 'Cushion trail: into the offset until the cushion is full, then into super' }
			],
			note: 'Solid: what the extra amount has built. Broken: what each trail still owes.',
			full: 'Cushion full'
		});
	});
});
