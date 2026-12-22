import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags, hasClass, mediaBlocks, rulesIn, styleOf, withDescendants, type Tag } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The trail lines on the introduction, the optional third among them, are a list (step 16 of the simple version, the owner,
 * 2026-11-25): each line's bullet is its trail's dot, the super trail's blue, the offset trail's
 * orange and the cushion trail's plum (the tokens the point lines' bullets use, `ChartWords.svelte`), hidden from screen readers;
 * the lead stays bold; half a line (0.75rem) after each. "Everything else is the same in every trail: ..."
 * follows the list as a paragraph of its own, with no bullet. The lines are drawn by the same
 * rules but for the dot's colour, so no trail is set to look the better (RG 36.24).
 */
const SOURCE = screenSource('MortgageVsSuper.svelte');
const flat = SOURCE.replace(/\s+/g, ' ');
const tags = allTags(SOURCE);
const css = rulesIn(styleOf(SOURCE));
const words = tags.find((tag) => tag.attributes['data-view'] === 'intro' && tag.attributes['data-part'] === 'words')!;

describe('The trail lines are a list with dot bullets', () => {
	it('a list of the three trail lines, each with its bullet hidden from screen readers and its lead in bold', () => {
		const lists = withDescendants(words).filter((tag) => tag.attributes['data-block'] === 'trails');
		expect(lists).toHaveLength(1);
		expect(lists[0].name).toBe('ul');
		expect(hasClass(lists[0], 'tt-trails')).toBe(true);
		expect(lists[0].attributes.role).toBe('list');
		expect(flat).toContain(
			'{#each page.trails as trail, n (trail.lead)} <li class="tt-trail" data-trail={TRAIL_LINES[n]} ><span class="tt-trail-bullet" aria-hidden="true">{POINT_DOT}</span><span class="tt-trail-text" ><strong>{trail.lead}</strong> {trail.text}</span ></li >'
		);
		expect(TEXT.page.trails.map((trail) => trail.lead)).toEqual(['The super trail -', 'The offset trail -', 'The cushion trail (optional) -']);
		expect(flat).toContain("const TRAIL_LINES = ['super', 'offset', 'cushion'] as const;");
	});

	it('"Everything else is the same in every trail" follows the list, as a paragraph with no bullet', () => {
		const children = words.children;
		const list = children.findIndex((tag: Tag) => tag.attributes['data-block'] === 'trails');
		const next = children[list + 1];
		expect(next.name).toBe('p');
		expect(withDescendants(next).some((tag) => hasClass(tag, 'tt-trail-bullet'))).toBe(false);
		expect(flat).toContain('</ul> <p class="tt-trail">{page.trailsBoth}</p>');
		// Before the list: the opening; after the paragraph: the second way in, then the example charts.
		expect(children[list - 1].attributes.class).toBe('tt-lead');
		expect(children[list + 2].attributes['data-block']).toBe('start-early');
		expect(children[list + 3].name).toBe('ExampleCharts');
	});

	it("the dot's colour is its trail's, and the list sets its own style", () => {
		expect(css.find((r) => r.selector === ".tt-trails li[data-trail='super'] .tt-trail-bullet")?.declarations).toBe('color: var(--tt-super, #2a78d6);');
		expect(css.find((r) => r.selector === ".tt-trails li[data-trail='offset'] .tt-trail-bullet")?.declarations).toBe('color: var(--tt-offset, #d95926);');
		expect(css.find((r) => r.selector === ".tt-trails li[data-trail='cushion'] .tt-trail-bullet")?.declarations).toBe('color: var(--tt-cushion, #a23a78);');
		expect(css.find((r) => r.selector === '.tt-trails')?.declarations).toContain('list-style: none;');
	});

	it('every line alike: every other rule on a trail line names no trail', () => {
		const onLines = css.filter((r) => /tt-trail/.test(r.selector));
		const bySide = onLines.filter((r) => /data-trail/.test(r.selector));
		expect(bySide).toHaveLength(3);
		for (const rule of bySide) expect(rule.declarations).toMatch(/^color: var\(--tt-(super|offset|cushion), #[0-9a-f]{6}\);$/);
	});

	it('the bullet in a gutter of its own and half a line after each line, as the point lines have', () => {
		expect(css.find((r) => r.selector === '.tt-trails li')?.declarations).toContain('grid-template-columns: 1.25em minmax(0, 1fr);');
		expect(css.find((r) => r.selector === '.tt-trails li + li')?.declarations).toBe('margin-top: 0.75rem;');
		// After the last line, the paragraph's own 0.75rem top margin.
		expect(css.find((r) => r.selector === 'p')?.declarations).toContain('margin: 0.75rem 0 0;');
		const chartWords = rulesIn(styleOf(screenSource('ChartWords.svelte')));
		expect(chartWords.find((r) => r.selector === 'li + li')?.declarations).toBe('margin-top: 0.75rem;');
		expect(chartWords.find((r) => r.selector === 'li')?.declarations).toContain('grid-template-columns: 1.25em minmax(0, 1fr);');
	});

	it('on paper a line is not split across two sheets', () => {
		const print = mediaBlocks(styleOf(SOURCE), /^print$/).flatMap((block) => rulesIn(block));
		const rule = print.find((r) => r.selector.split(',').map((part) => part.trim()).includes('.tt-trails li'));
		expect(rule?.declarations).toContain('break-inside: avoid;');
	});
});
