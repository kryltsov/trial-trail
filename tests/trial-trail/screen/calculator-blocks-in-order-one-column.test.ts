import { describe, it, expect } from 'vitest';
import { allTags, containerBlocks, hasClass, outsideAtRules, rulesIn, styleOf, withDescendants, type Tag } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The calculator in one column, below 62rem of the tool's own width (step 7 of the simple version,
 * the owner, 2026-11-21 and 22): a phone or a tablet. The page reads as it did before step 7: the
 * controls (your figures, the assumptions, the slim bar), then the results (the chart with its words
 * and statements, then what it takes out of pay and "About this run"), then the statements and "How
 * this calculator works". Step 8 adds the drawer's two buttons (shown on a wide screen only) and, at
 * every width, "Before you start" after the results.
 *
 * Read from the markup, whose order is the order on a narrow screen and on paper, and from the
 * styles: nothing outside a width rule lays the calculator out in columns.
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const tags = allTags(SOURCE);
const work = tags.filter((tag) => tag.attributes['data-view'] === 'calculator' && tag.attributes['data-part'] === 'work')[0];

/** The calculator's blocks, by name, in markup order. */
function blocksOf(tag: Tag): string[] {
	return withDescendants(tag)
		.map((inner) => {
			if (inner.attributes['aria-labelledby'] === 'tt-yours-heading') return 'yours';
			if (inner.attributes['aria-labelledby'] === 'tt-assumptions-heading-fields') return 'assumptions';
			const named = String(inner.attributes['data-block']);
			if (['bar', 'drawer-close', 'drawer-open', 'before-calculator'].includes(named)) return named;
			if (inner.name === 'Results') return `results ${inner.attributes.part}`;
			if (inner.name === 'Statements' || inner.name === 'HowItWorks') return inner.name;
			if (inner.attributes['data-column']) return `column ${inner.attributes['data-column']}`;
			return null;
		})
		.filter((name): name is string => name !== null);
}

describe('The calculator in one column (below 62rem)', () => {
	it('the controls, then the results, then the statements and how it works', () => {
		expect(blocksOf(work)).toEqual(['column controls', 'drawer-close', 'yours', 'assumptions', 'bar', 'column results', 'drawer-open', 'results head', 'results more', 'Statements', 'HowItWorks', 'before-calculator']);
	});

	it('the two columns are the two boxes in .tt-work, and the results column holds both parts of the results', () => {
		const box = withDescendants(work).filter((tag) => hasClass(tag, 'tt-work'));
		expect(box).toHaveLength(1);
		expect(box[0].children.map((child) => child.attributes['data-column'])).toEqual(['controls', 'results']);
		// Step 8: "Your figures" first (while the drawer is closed), then "Before you start". Step 8b: the
		// statements and "How this calculator works" end the column, in the order they always had. Step 16
		// (the owner, 2026-11-25): "Before you start" moves to the end, after "How this calculator works".
		const name = (child: Tag) =>
			child.name === 'Results' ? `Results ${child.attributes.part}` : child.name === 'Statements' || child.name === 'HowItWorks' ? child.name : hasClass(child, 'tt-drawer-open') ? 'drawer-open' : String(child.attributes['data-block']);
		// Step 12: what follows the first part of the results is in one box, `.tt-after`, so while the
		// result is held beside the open drawer it starts below the drawer; read through it, the order
		// is the same.
		const column = box[0].children[1].children.flatMap((child) => (hasClass(child, 'tt-after') ? child.children : [child]));
		expect(box[0].children[1].children.filter((child) => hasClass(child, 'tt-after'))).toHaveLength(1);
		expect(column.map(name)).toEqual(['drawer-open', 'Results head', 'Results more', 'Statements', 'HowItWorks', 'before-calculator']);
	});

	it('no rule outside a width rule lays the calculator out in a grid or makes a column stick', () => {
		const plain = rulesIn(outsideAtRules(styleOf(SOURCE))).filter((rule) => /tt-work|tt-fields|tt-results-col/.test(rule.selector));
		expect(plain.length).toBeGreaterThan(0);
		for (const rule of plain) {
			expect(rule.declarations, rule.selector).not.toMatch(/display\s*:\s*grid|grid-template|position\s*:\s*sticky|overflow-y\s*:\s*auto/);
		}
	});

	it('the only width rule is the one at 62rem', () => {
		const queries = [...styleOf(SOURCE).matchAll(/@container([^{]*)\{/g)].map((m) => m[1].trim());
		expect(queries).toEqual(['tt (min-width: 62rem)']);
		expect(containerBlocks(styleOf(SOURCE), /^tt \(min-width: 62rem\)$/)).toHaveLength(1);
	});
});
