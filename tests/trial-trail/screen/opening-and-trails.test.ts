import { describe, it, expect } from 'vitest';
import { openingWords, TEXT, trailWords } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';

/**
 * The page's opening and the trail lines, the third for the optional cushion trail (the plan, F61 items 7 and 9). The opening was
 * approved by the owner on 2026-11-03, with "and from then the super rules let you start taking it out"
 * settled on approving step 5a's plan (2026-11-04), and "until the offset could pay off the loan or
 * you reach an age you choose" on 2026-11-11 (step 5l); the trail lines on 2026-11-04, with " -"
 * after each lead in place of ":" on 2026-11-25 (step 16 of the simple version, NEW, approved).
 *
 * Each side keeps its plus and its catch said as plainly as the other's: facts become advice when
 * two options are described "to suggest that one compares more favourably than the other"
 * (RG 36.24). 15% and 60 are read from the rules file.
 */
describe('The opening', () => {
	const facts = factsFrom();

	it('is the two approved paragraphs, in place of the old lead', () => {
		expect(TEXT.page.opening).toEqual([
			'Say you have some spare pay each year. You can put it in your mortgage offset: it cuts the interest on your loan, you can take it out at any time, and once the offset matches what you owe you pay no interest at all. Or you can salary sacrifice it into super: it is taxed at 15% on the way in rather than at your own income tax rate, it generally stays there until you are 60, and from then the super rules let you start taking it out, to pay off the loan or for anything else.',
			// Step 4 of the simple version (NEW, a draft): no age you choose.
			"This calculator tries both with your own figures. It follows the same before-tax amount down each trail, month by month, until the money in the offset could pay off the loan, and shows what each adds up to in today's dollars. It does not say which one to take."
		]);
		expect('lead' in TEXT.page).toBe(false);
	});

	it('reads 15% and 60 from the rules', () => {
		const other = openingWords({ ...facts, contributionsTax: '16%', preservationAge: '61' })[0];
		expect(other).toContain('taxed at 16% on the way in');
		expect(other).toContain('until you are 61, and from then the super rules');
	});
});

describe('The trail lines', () => {
	const facts = factsFrom();

	it('are the approved words', () => {
		expect(TEXT.page.trails).toEqual([
			{ lead: 'The super trail -', text: 'the extra amount is salary sacrificed into super, where it can go toward the loan from 60.' },
			{ lead: 'The offset trail -', text: 'the extra amount is taken as pay, taxed, and put in your offset, where it goes toward the loan now.' },
			{
				lead: 'The cushion trail (optional) -',
				text: 'the extra amount goes into your offset, as in the offset trail, until it holds an amount you choose, the cushion. After that it goes into super, as in the super trail.'
			}
		]);
		expect(TEXT.page.trailsBoth).toBe("Everything else is the same in every trail: your pay, your loan's repayments, and your employer's super.");
	});

	it('reads 60 from the rules', () => {
		expect(trailWords({ ...facts, preservationAge: '61' })[0].text).toContain('toward the loan from 61.');
	});
});
