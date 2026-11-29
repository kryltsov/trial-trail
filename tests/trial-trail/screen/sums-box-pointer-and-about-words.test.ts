import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { BARRED, DASHES } from '../lib/words.js';

/**
 * Step 20 of the simple version (the owner, 2026-11-28). The NEW words, as the owner approved them,
 * held in the text files (`text.ts`, `page-text.ts`) and nowhere in the components:
 * - the walk's box above "How this calculator works" at the end of Example 1, its title revised the
 *   same day so it does not repeat the assumptions' "How the sums are done";
 * - the line at the end of Example 2, 3 and 4;
 * - "About this calculator", the heading of the box after the results once there are results.
 * And the rules section's intro, split into its two sentences so the second can be bold, reads as
 * before.
 */
describe('The words of step 20', () => {
	it("the walk's box, as approved", () => {
		expect(TEXT.walk.how).toEqual({
			title: 'The sums, step by step',
			description: [
				"The sums behind every part above, in the order they are done, with this example's figures carried through. They are shown once, here: the other examples use the same sums with their own figures."
			]
		});
	});

	it('the line at the end of Example 2, 3 and 4, as approved', () => {
		expect(TEXT.walk.howPointer).toBe('The sums, step by step, are shown once, at the end of Example 1.');
	});

	it('the heading of the box after the results, as approved', () => {
		expect(TEXT.page.before.withResults).toBe('About this calculator');
	});

	it("the rules intro's two sentences make the intro as it was", () => {
		expect(TEXT.statements.rules.lead).toBe('Fixed by law, so they are not fields.');
		expect(TEXT.statements.rules.checked(FACTS)).toBe(TEXT.how.foot(FACTS));
		expect(`${TEXT.statements.rules.lead} ${TEXT.statements.rules.checked(FACTS)}`).toBe(TEXT.statements.rules.intro(FACTS));
	});

	it('no barred word and no dash in any of them', () => {
		const all = [TEXT.walk.how.title, ...TEXT.walk.how.description, TEXT.walk.howPointer, TEXT.page.before.withResults];
		for (const words of all) {
			expect(words, words).not.toMatch(BARRED);
			expect(words, words).not.toMatch(DASHES);
			for (const word of ['better off', 'earlier', 'sooner']) expect(words.toLowerCase(), words).not.toContain(word);
		}
	});
});
