import { describe, it, expect } from 'vitest';
import { allTags, hasClass, markupTree, type Tag } from '../lib/markup.js';
import { screenFiles, screenSource } from '../lib/screen.js';

/**
 * A printed page is a record of one use, so it has to carry the statements ASIC Instrument
 * 2022/603 requires (the plan, section 11, rows 7(1)(f) and 7(1)(h); step 3c's plan, B1).
 *
 * The tool has one way to leave something off paper: the class `tt-screen`. So the test reads each
 * component's markup and asks that nothing marked `tt-screen` is, or holds, a required statement:
 * the instrument's own sentence (in both places it is shown), the "Before you start" box, the
 * headline card, the limitations, the assumptions, the rules and "How this calculator works".
 *
 * One part is looked past: what sits inside an element marked `data-walk`: the walk's drawer
 * (step 5e; retired in step 4 of the simple version and rebuilt in its step 5), which holds a copy of
 * the results for a fixed example while the page's own copies stay where they are. Until step 11 it
 * was marked `data-example`, which the four example charts' numbering also used, so what sat inside
 * an example chart was looked past too.
 */

/** The `data-block` of each part of the page that has to be on paper. */
// Step 4: the results chart with its words ('chart') in place of the headline card.
const REQUIRED_BLOCKS = ['before', 'chart', 'limits', 'assumptions', 'rules', 'how'];
/** The components that hold them. Marking one of these `tt-screen` would take its statements off paper. */
const REQUIRED_COMPONENTS = ['Results', 'Statements', 'HowItWorks'];

export function isRequired(tag: Tag): boolean {
	if ('data-lawful' in tag.attributes) return true;
	if (REQUIRED_COMPONENTS.includes(tag.name)) return true;
	const block = tag.attributes['data-block'];
	return typeof block === 'string' && REQUIRED_BLOCKS.includes(block);
}

/** A tag and everything inside it, except what sits inside a `data-walk` element. */
export function withDescendantsNotWalk(tag: Tag): Tag[] {
	if ('data-walk' in tag.attributes) return [tag];
	return [tag, ...tag.children.flatMap(withDescendantsNotWalk)];
}

/** What a component leaves off paper that it must not: each marked tag that is, or holds, a required one. */
export function leftOffPaper(source: string): string[] {
	const found: string[] = [];
	for (const marked of allTags(source).filter((tag) => hasClass(tag, 'tt-screen'))) {
		for (const inside of withDescendantsNotWalk(marked).filter(isRequired)) {
			found.push(`<${marked.name} class="${marked.classes}"> leaves <${inside.name}> off paper`);
		}
	}
	return found;
}

describe('Paper keeps every required statement', () => {
	const components = screenFiles('.svelte');
	const tagsOf = (name: string) => allTags(screenSource(name));

	it.each(components)('%s marks nothing required as left off paper', (name) => {
		expect(leftOffPaper(screenSource(name))).toEqual([]);
	});

	it("the instrument's statement is on the page twice: before the fields, and with the headline", () => {
		expect(tagsOf('MortgageVsSuper.svelte').filter((tag) => 'data-lawful' in tag.attributes)).toHaveLength(1);
		expect(tagsOf('Results.svelte').filter((tag) => 'data-lawful' in tag.attributes)).toHaveLength(1);
	});

	it('each required part is where the test expects it, so the test is not passing on nothing', () => {
		const blocksIn = (name: string) => tagsOf(name).map((tag) => tag.attributes['data-block']);
		expect(blocksIn('MortgageVsSuper.svelte')).toContain('before');
		expect(blocksIn('Results.svelte')).toContain('chart');
		expect(blocksIn('Statements.svelte')).toEqual(expect.arrayContaining(['limits', 'assumptions', 'rules']));
		expect(blocksIn('HowItWorks.svelte')).toContain('how');
		const used = tagsOf('MortgageVsSuper.svelte').map((tag) => tag.name);
		expect(used).toEqual(expect.arrayContaining(REQUIRED_COMPONENTS));
	});

	it('the tool does leave things off paper: the sliders, the hints, the bar and the range button among them', () => {
		const marked = (name: string) => tagsOf(name).filter((tag) => hasClass(tag, 'tt-screen'));
		expect(marked('Field.svelte').length).toBeGreaterThanOrEqual(2);
		expect(marked('MortgageVsSuper.svelte').some((tag) => tag.attributes['data-block'] === 'bar')).toBe(true);
		expect(marked('MortgageVsSuper.svelte').some((tag) => tag.attributes['data-block'] === 'privacy')).toBe(true);
		expect(marked('SimpleChart.svelte').some((tag) => 'data-readout' in tag.attributes)).toBe(true);
	});

	describe('the checker sees what it must see', () => {
		it("a wrapper marked tt-screen around the instrument's statement fails", () => {
			expect(leftOffPaper('<div class="tt-box tt-screen"><p data-lawful>{LAWFUL}</p></div>')).toHaveLength(1);
		});

		it('so does a required block marked itself, a mark set by a directive, and a marked component', () => {
			expect(leftOffPaper('<section class="tt-screen" data-block="limits"></section>')).toHaveLength(1);
			expect(leftOffPaper('<div class:tt-screen={closed}>{#if open}<div data-block="chart"></div>{/if}</div>')).toHaveLength(1);
			expect(leftOffPaper('<div class="tt-screen"><Statements {entry} /></div>')).toHaveLength(1);
			expect(leftOffPaper('<div class={open ? "tt-a tt-screen" : "tt-a"}><p data-lawful></p></div>')).toHaveLength(1);
		});

		it('a marked part with nothing required in it passes, and a class that only looks like the mark is not one', () => {
			expect(leftOffPaper('<p class="tt-hint tt-screen">{hint}</p><p data-lawful>{LAWFUL}</p>')).toEqual([]);
			expect(leftOffPaper('<div class="tt-screen-only"><p data-lawful></p></div>')).toEqual([]);
		});

		it('what sits inside a data-walk element is looked past, and nothing else is', () => {
			expect(leftOffPaper('<div class="tt-screen"><div data-walk><Results part="walk" /></div></div>')).toEqual([]);
			expect(leftOffPaper('<div class="tt-screen"><div data-walk></div><p data-lawful></p></div>')).toHaveLength(1);
			expect(leftOffPaper('<div class="tt-screen" data-walk><p data-lawful></p></div>')).toEqual([]);
		});

		it('the tree keeps what sits inside a block', () => {
			const [outer] = markupTree('<div class="a">{#each rows as row (row)}<p data-block="how">{row}</p>{/each}</div>');
			expect(outer.children.map((tag) => tag.attributes['data-block'])).toEqual(['how']);
		});
	});
});
