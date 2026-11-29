import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { superAccessWords } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The hint on the A line's "Before 60, super generally cannot be used on the loan." (step 5 of the
 * simple version, 2026-11-22) quotes the other three sentences of "When super can be used", typed
 * once in `page-text.ts`, and tells Sam's and Pete's stories under the any-amount sentence, word for
 * word as the owner approved them on 2026-11-16, with "in any amount" in place of
 * "in one payment" since step 11 (the owner, 2026-11-23).
 */
describe('The hint on "Before 60, ..."', () => {
	const hint = TEXT.walk.hints.access;
	const items = superAccessWords(FACTS).items;

	it('sits on the first sentence, and its box holds the other three, quoted', () => {
		expect(hint.term).toBe(items[0]);
		expect(hint.term).toBe('Before 60, super generally cannot be used on the loan.');
		expect(hint.paragraphs.map((p) => p.text)).toEqual([items[1], items[2], items[3]]);
		expect(hint.paragraphs.map((p) => p.strong)).toEqual(['retire or leave a job', 'transition-to-retirement (TTR) pension', 'From 65']);
		for (const p of hint.paragraphs) expect(p.text).toContain(p.strong!);
	});

	it('tells Sam and Pete under the any-amount sentence', () => {
		expect(hint.paragraphs[0].stories).toEqual([
			{
				name: 'Sam',
				text: 'Sam is 61 and has two jobs. Sam leaves one and keeps the other. The super built up to that day can be taken in any amount. What the job Sam kept pays into super after that day stays locked until Sam leaves that job too, or turns 65.'
			},
			{
				name: 'Pete',
				text: 'Pete retires at 61 and starts a new job at 62. The super built up to the day Pete retired can be taken in any amount, then or later. What the new job pays into super stays locked until Pete leaves it, or turns 65.'
			}
		]);
		expect(hint.paragraphs[1].stories).toBeUndefined();
		expect(hint.paragraphs[2].stories).toBeUndefined();
	});
});
