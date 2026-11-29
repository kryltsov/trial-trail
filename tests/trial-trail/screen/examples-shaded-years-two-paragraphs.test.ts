import { describe, it, expect } from 'vitest';
import { FACTS, factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { PAGE_TEXT, superAccessWords } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rules } from '$lib/trial-trail/rules/types.js';

/**
 * The shaded years (step 6 of the simple version, the owner's words, NEW, approved 2026-11-22). In
 * the "Four examples" paragraphs, "The shaded years are 60 to 65, set out under "When super can be
 * used"." is replaced by two paragraphs, and the walk's chart step, which quoted that sentence,
 * quotes the two. In "When super can be used" the second sentence becomes "From 60 to 64, once you
 * retire or leave a job, the super built up to that day can be taken in any amount.", and the
 * walk's hint on "Before 60, ..." quotes it as it is. 60, 64, 65, 4% and 10% are read from the
 * rules: with the rules moved to 61, 66, 5% and 12%, every one moves.
 */
const moved: Rules = {
	...RULES_2026_27,
	preservationAge: { ...RULES_2026_27.preservationAge, value: 61 },
	unrestrictedAccessAge: { ...RULES_2026_27.unrestrictedAccessAge, value: 66 },
	ttrMinimumDraw: { ...RULES_2026_27.ttrMinimumDraw, value: 0.05 },
	ttrMaximumDraw: { ...RULES_2026_27.ttrMaximumDraw, value: 0.12 }
};

const FIRST =
	'The shaded years are 60 to 65. From 60, super can be used on the loan once you stop working in a job. If you retire, or leave one of your jobs, the super built up to that day can be taken, all of it or in parts, then or later. Starting work again does not change that: only what a new job pays into super after that day stays locked, until you leave that job too or turn 65.';
const SECOND =
	'If you keep working without leaving a job, super can be drawn only as a transition-to-retirement (TTR) pension: each year at least 4% and at most 10% of its balance. That is why 60 to 65 is shaded: drawn this way, paying off what the super trail still owes can take more than one year. The results count those payments, and give the month the loan would then be paid off. From 65 the limit ends, and super can be taken in any amount, whether you work or not.';

describe('The shaded years, in two paragraphs', () => {
	const intro = TEXT.charts.simple.describe.intro(FACTS);

	it('close the "Four examples" paragraphs, in place of the old sentence', () => {
		expect(intro.slice(-2)).toEqual([FIRST, SECOND]);
		expect(intro.join(' ')).not.toContain('set out under');
		expect(intro[3].endsWith(`The chart follows what the super trail still owes on to point ● C.`)).toBe(true);
	});

	it('every age and share is read from the rules', () => {
		const shaded = TEXT.charts.simple.describe.intro(factsFrom(moved)).slice(-2);
		expect(shaded[0]).toBe(FIRST.replaceAll('60', '61').replaceAll('65', '66'));
		expect(shaded[1]).toBe(SECOND.replaceAll('60', '61').replaceAll('65', '66').replace('at least 4%', 'at least 5%').replace('at most 10%', 'at most 12%'));
	});

	it("the walk's chart step quotes the same two paragraphs", () => {
		expect(TEXT.walk.steps.chart.description.slice(1)).toEqual([FIRST, SECOND]);
	});

	it('"When super can be used": the corrected second sentence, from the rules', () => {
		expect(PAGE_TEXT.before.access.items[1]).toBe('From 60 to 64, once you retire or leave a job, the super built up to that day can be taken in any amount.');
		expect(superAccessWords(factsFrom(moved)).items[1]).toBe('From 61 to 65, once you retire or leave a job, the super built up to that day can be taken in any amount.');
		expect(PAGE_TEXT.before.access.items.join(' ')).not.toContain('one payment');
	});

	it('the walk\'s hint on "Before 60, ..." still quotes "When super can be used" word for word', () => {
		const hint = TEXT.walk.hints.access;
		const items = superAccessWords(FACTS).items;
		expect(hint.term).toBe(items[0]);
		expect(hint.paragraphs.map((p) => p.text)).toEqual(items.slice(1));
		expect(hint.paragraphs[0].text).toBe('From 60 to 64, once you retire or leave a job, the super built up to that day can be taken in any amount.');
		expect(hint.paragraphs[0].text).toContain(hint.paragraphs[0].strong!);
	});
});
