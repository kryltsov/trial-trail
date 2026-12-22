import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { superAccessWords } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * Point D from 60 on: no access sentence, as point A's line has none from 60 on. The first example
 * with $50,000 (D at 60 and 11 months), and the fourth with $20,000, whose A is after 60 too.
 */
describe('Point D from 60 on', () => {
	it.each([
		[1, 50_000],
		[4, 20_000]
	] as const)('example %i with a cushion of %i: no sentence of the access rules', (n, cushion) => {
		const { line } = onScreen(exampleWith(n, { cushion }));
		expect(line('D')).not.toBeNull();
		for (const sentence of superAccessWords(FACTS).items) expect(line('D')).not.toContain(sentence);
	});
});
