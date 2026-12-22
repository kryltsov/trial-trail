import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { DASHES } from '../lib/words.js';
import { stringsIn } from '../lib/screen.js';

/**
 * The walk's words (step 5 of the simple version, 2026-11-22), every one listed in step 5's plan and
 * approved there by the owner. They are typed once, in `text.ts` (`TEXT.walk`), with the sentences
 * they share with the "Five examples" paragraphs typed once there too. None ranks a trail or says
 * which to take, and none has a long dash.
 */
const BARRED = /\b(recommend\w*|should|better|best|wins?|better off|earlier|sooner)\b/i;

describe("The walk's words", () => {
	const walk = TEXT.walk;
	const hints = exampleRuns().map(({ outcome }) => walkHints(outcome.chart)!);
	const every = [...stringsIn(walk), walk.tab(1), ...hints.flatMap((h) => stringsIn(h))];

	it('the page line, the button, and no foot', () => {
		// Step 13 (the owner, NEW, approved 2026-11-24): the line for the one scroll.
		expect(walk.line).toBe(
			'You can walk through the results for the five examples above, shown in full as the calculator shows them, with a note above each part on what it shows, so the results for your own figures are easier to read.'
		);
		expect(walk.button).toBe('Walk through the examples');
		// Back, Next and "Step 1 of 7" went with the steps (the owner's explicit removal).
		// Step 20 (the owner, 2026-11-28): the box above "How this calculator works" at the end of Example
		// 1, and the line that ends the other tabs (their words: `sums-box-pointer-and-about-words.test.ts`).
		expect(Object.keys(walk)).toEqual(['line', 'button', 'tabs', 'tab', 'how', 'howPointer', 'steps', 'cushionSteps', 'hints']);
		expect(walk.how.title).toBe('The sums, step by step');
		expect(walk.howPointer).toBe('The sums, step by step, are shown once, at the end of Example 1.');
	});

	it('the eight titles and descriptions, as approved', () => {
		const s = walk.steps;
		expect(Object.values(s).map((step) => step.title)).toEqual([
			'The scenario',
			'The chart',
			'Points ● A and ● B',
			'At point ● B, then point ● C',
			'Three statements with the results',
			// Step 17 (NEW, approved by the owner 2026-11-26).
			'Super toward the loan',
			'The cost in pay',
			'Notes on this run'
		]);
		// Since step 6 of the simple version each description is a list of paragraphs.
		expect(s.scenario.description).toEqual([
			"The first line of the results: the figures the run is worked out from, read back in one sentence. Here they are the example's; in the calculator they are the figures you set. Nothing in this walk can be changed."
		]);
		expect(s.chart.description).toEqual([
			'Under it, the chart follows the extra amount down both trails, month by month, from the start to point ● C. Solid lines show what the extra amount has built in each trail. Dashes and dots show what each trail still owes on the loan. This example has no offset cushion. With one, the chart also draws the cushion trail, from the month its cushion is full, with its own point ● D, as in Example 5.',
			'The shaded years are 60 to 65. From 60, super can be used on the loan once you stop working in a job. If you retire, or leave one of your jobs, the super built up to that day can be taken, all of it or in parts, then or later. Starting work again does not change that: only what a new job pays into super after that day stays locked, until you leave that job too or turn 65.',
			'If you keep working without leaving a job, super can be drawn only as a transition-to-retirement (TTR) pension: each year at least 4% and at most 10% of its balance. That is why 60 to 65 is shaded: drawn this way, paying off what the super trail still owes can take more than one year. The results count those payments, and give the month the loan would then be paid off. From 65 the limit ends, and super can be taken in any amount, whether you work or not.'
		]);
		expect(s.marks.description).toEqual([
			'Under the chart, a line for each letter, first points ● A and ● B. Point ● A is the month the super from the extra amount reaches what the super trail still owes. Point ● B is the month the money in the offset reaches what the offset trail still owes. Each line gives the month, the age then, and both amounts.'
		]);
		expect(s.later.description).toEqual(['The last two lines: both trails side by side at point ● B, then point ● C. Point ● C is the month the loan is paid off by its normal repayments alone.']);
		// Step 13 (the owner, NEW, approved 2026-11-24): reordered to the page's order since step 12.
		expect(s.statements.description).toEqual([
			"Under the lines, three statements that stay with the results: how every amount above is measured, two things the figures do not show, and a statement ASIC's rules require with the results."
		]);
		// Step 17 (F97 item 3, NEW, approved by the owner 2026-11-26).
		expect(s.payingOff.description).toEqual([
			'A part for the super trail, because only super has rules on when and how it can be taken out. From 60, or from the month after point ● A if that comes later, it counts the TTR payments that could pay off what the super trail still owes if you keep working, and gives the month the loan would then be paid off. It also gives the one payment that could do it if you retire or leave a job then. With an offset cushion, the cushion trail has a part like this of its own, as in Example 5.'
		]);
		expect(s.pay.description).toEqual([
			'The next part of the results: what the extra amount takes out of pay in the super trail, what the offset trail puts in the offset from the same pay, and the loan repayment both trails make. Its small chart shows what reaches each trail from each $1,000, after tax.'
		]);
		expect(s.about.description).toEqual([
			'The last part of the results, shown only when the figures need a note, such as more than one salary fitting the take-home pay, or a year with less room under the cap than the extra amount.'
		]);
	});

	it('the sentences the walk shares with "Five examples" are the same words there', () => {
		const intro = TEXT.charts.simple.describe.intro(FACTS);
		expect(intro[0].endsWith('Solid lines show what the extra amount has built in each trail. Dashes and dots show what each trail still owes on the loan.')).toBe(true);
		expect(intro[1]).toContain(walk.steps.later.description[0].replace('The last two lines: both trails side by side at point ● B, then point ● C. ', ''));
		expect(intro[3]).toBe(walk.hints.atB.paragraphs[0].text);
		// Step 6: the chart step quotes the two paragraphs on the shaded years, the last two.
		expect(walk.steps.chart.description.slice(1)).toEqual(intro.slice(5));
	});

	it('the new hints, as approved', () => {
		expect(walk.hints.reaches.paragraphs[0].text).toBe(
			"Reaches: is as much as, or more than. From that month the trail's own money would be enough to pay out what that trail still owes on the loan, if it can be used on the loan then."
		);
		expect(walk.hints.offset.paragraphs[0].text).toBe(
			'The offset is a bank account linked to the loan. The money in it stays yours: it can be taken out, or put on the loan, in any month, at any age. While it is there, interest is charged only on what is owed less the money in the offset. At point ● B it is as much as what is still owed, so it could pay the loan out that month.'
		);
		expect(hints[0].todaysDollars.paragraphs[0].text).toBe(
			"Today's dollars are what an amount would be worth now. Wages and prices rise over the years, so a dollar years from now buys less than a dollar does now, and each amount above is brought back to what it is worth now. That lets amounts from different years be set side by side. In this example, the $81,156 in the offset at point ● B is $150,507 in the dollars of September 2043."
		);
	});

	it('no barred word, no long dash, no control character', () => {
		for (const words of every) {
			expect(BARRED.exec(words)?.[0], words).toBeUndefined();
			expect(DASHES.test(words), words).toBe(false);
			// eslint-disable-next-line no-control-regex
			expect(/[\u0000-\u001f\u007f]/.test(words), words).toBe(false);
		}
	});
});
