import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { paperRecord } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { allTags, hasClass } from '../lib/markup.js';
import { example, ran, screenSource } from '../lib/screen.js';

/**
 * Wordings on paper only (step 3c's plan, B6; the owner, 2026-10-12). A printed page is
 * a record of one use, so it says what was run and when the rules were checked. And a paragraph
 * of the screen talks about pressing things, which a sheet of paper cannot do, so it has a wording
 * for paper. (The range panel's, the second such paragraph, went with the panel in step 4.)
 *
 * The tool never reads the clock. It is handed the month the run starts in, so that is the date a
 * printed page can state. The day is in the browser's own page header.
 */
describe('The words that are on paper only', () => {
	const october = { year: 2026, month: 10 };

	it('under the title, when a result was worked out', () => {
		const inputs = example();
		expect(ran(inputs).ok).toBe(true);
		expect(paperRecord(inputs.today, true)).toBe('A printed record of one run of this calculator, worked out for October 2026. Rules for 2026-27, last checked 11 October 2026.');
	});

	it('under the title, when no result was worked out', () => {
		expect(paperRecord(october, false)).toBe(
			'Printed in October 2026 before a result was worked out: a figure is not set, or is outside what the calculator can run. Rules for 2026-27, last checked 11 October 2026.'
		);
	});

	it('nothing, before the page has been handed its month', () => {
		expect(paperRecord(null, false)).toBeNull();
		expect(paperRecord(null, true)).toBeNull();
	});

	it('under "Assumptions", in place of the screen\'s instructions', () => {
		expect(TEXT.common.assumptions.paperIntro).toBe('Four figures nobody knows in advance, and a retirement age you may leave blank. How each button figure was worked out is explained in the calculator, under "About this figure".');
	});

	describe('each is shown on paper only, with the screen\'s wording left off paper beside it', () => {
		/** How many tags in a component carry a mark. */
		const marked = (name: string, mark: string) => allTags(screenSource(name)).filter((tag) => hasClass(tag, mark)).length;

		it('the record line', () => {
			const source = screenSource('MortgageVsSuper.svelte');
			expect(/<p class="[^"]*\btt-paper\b[^"]*"[^>]*>\{record\}<\/p>/.test(source)).toBe(true);
		});

		it('the two paragraphs under "Assumptions"', () => {
			const source = screenSource('MortgageVsSuper.svelte');
			expect(/<p class="[^"]*\btt-screen\b[^"]*">\{TEXT\.common\.assumptions\.intro\}<\/p>/.test(source)).toBe(true);
			expect(/<p class="[^"]*\btt-paper\b[^"]*">\{TEXT\.common\.assumptions\.paperIntro\}<\/p>/.test(source)).toBe(true);
		});

		/**
		 * Step 5b's plan (approved 2026-11-04): under the extra amount's spare form, the line that
		 * says what before-tax amount it stands for is printed, so a sheet shows the amount the run
		 * used. It is the screen's own line, not a wording of its own: on the screen it sits under the
		 * hint, which is left off paper.
		 */
		it("the extra amount's before-tax line, the screen's own words", () => {
			const source = screenSource('MortgageVsSuper.svelte');
			expect(/<p class="[^"]*\btt-paper\b[^"]*"[^>]*>\{extraPaper\}<\/p>/.test(source)).toBe(true);
			expect(source).toContain('const extraPaper = $derived(extraOnPaper(entry));');
		});

		it('no other word is on paper only: three marks in the calculator, and How it works for paper (the range panel and its paper paragraph went in step 4)', () => {
			expect(marked('MortgageVsSuper.svelte', 'tt-paper')).toBe(3);
			for (const name of ['Results.svelte', 'Statements.svelte', 'SimpleChart.svelte', 'ExampleCharts.svelte', 'ChartWords.svelte', 'HeadStart.svelte']) {
				expect(marked(name, 'tt-paper'), name).toBe(0);
			}
			// Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" is on
			// screen in the walk, and the calculator keeps its copy for paper only. One mark, on its section,
			// set only for that copy; its words are the walk's, so none is a wording of paper's own.
			expect(marked('HowItWorks.svelte', 'tt-paper')).toBe(1);
			expect(screenSource('HowItWorks.svelte')).toContain("class:tt-paper={place === 'paper'}");
			expect(screenSource('MortgageVsSuper.svelte')).toContain('<HowItWorks place="paper" />');
		});
	});
});
