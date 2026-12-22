import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { fieldSpec, parseBox } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { problemSentences, toEntered } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { entryWith } from '../lib/cushion-screen.js';

/**
 * A cushion under $0 is refused with a sentence of its own. The box has to let the minus sign through
 * for that: a field that takes no sign reads "-5000" as blank, and the visitor would be told nothing.
 */
describe('A negative cushion', () => {
	it('the box keeps the minus sign', () => {
		expect(parseBox('-5,000', fieldSpec('cushion'))).toBe(-5000);
	});

	it('the run is refused, with one sentence', () => {
		const given = toEntered(entryWith(-5000));
		const outcome = runChart(given);
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		expect(problemSentences(outcome.problems, given)).toEqual(['The offset cushion cannot be less than $0.']);
	});
});
