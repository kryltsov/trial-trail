import { describe, it, expect } from 'vitest';
import { containerBlocks, mediaBlocks, outsideAtRules, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * With the controls drawer closed, only the chart widens (step 8 of the simple version, the owner,
 * 2026-11-22). The results chart carries its own cap, 46rem (`SimpleChart.svelte`); while the drawer
 * is closed on a wide screen the calculator lifts it for that chart alone, so the chart lays itself
 * out at the results column's width (F43). The lines of text stay about 46rem wide, open or closed:
 * the scenario, the point lines, the three statements, the cost in pay, "About this run" and
 * "Before you start". The four example charts and the walk keep their cap. On paper the lines are
 * as wide as the sheet, as before.
 */

const CSS = styleOf(screenSource('MortgageVsSuper.svelte'));
const [wide] = containerBlocks(CSS, /^tt \(min-width: 62rem\)$/);
const [paper] = mediaBlocks(CSS, /^print$/);
const TEXT_LINES = ['.tt-results-col :global(p)', '.tt-results-col :global(li)', '.tt-results-col :global(.tt-card)'];

// Step 8b (the owner, 2026-11-22): on a wide screen the results chart is as wide as the results,
// at most 1,100 px, with the drawer open or closed; the lines of text stay at 46rem.

describe('With the drawer closed, only the chart widens', () => {
	it('the cap is lifted for the results chart only, open or closed (step 8b), only in the width rule', () => {
		const rules = rulesIn(wide).filter((rule) => rule.selector.includes('.tt-simple'));
		const LIFT = '.tt-results-col :global(.tt-simple)';
		expect(rules.filter((rule) => rule.selector === LIFT)).toEqual([{ selector: LIFT, declarations: 'max-width: none;' }]);
		// Since step 12 the held part's rules name the chart too: where it is held, its room, its
		// shadow, and the side room of its key and readout. They are allowed by name, and may set only
		// where it sits and its look, never a width: any other rule naming the chart fails here.
		const HELD: Record<string, string[]> = {
			// The side room of the text column (step 12), the chart's key and readout among its blocks.
			".tt-results-col :global(.tt-results > :not([data-block='chart'])), .tt-results-col :global([data-block='chart'] > [data-line='scenario']), .tt-results-col :global([data-hold-lines]), .tt-results-col :global([data-chart-room] > .tt-simple > :not(.tt-measure))": ['margin-inline'],
			'.tt-hold-all :global([data-held]), .tt-hold-chart :global([data-chart-room] > .tt-simple)': ['position', 'top', 'z-index', 'background'],
			'.tt-hold-chart :global([data-chart-room] > .tt-simple)': ['display', 'margin-top', 'padding-top'],
			'.tt-hold-all :global([data-held])::after, .tt-hold-chart :global([data-chart-room] > .tt-simple)::after': ['content', 'display', 'height', 'margin-inline', 'margin-bottom', 'background', 'opacity', 'pointer-events'],
			'.tt-is-held.tt-hold-all :global([data-held])::after, .tt-is-held.tt-hold-chart :global([data-chart-room] > .tt-simple)::after': ['opacity']
		};
		for (const rule of rules.filter((rule) => rule.selector !== LIFT)) {
			expect(Object.keys(HELD), rule.selector).toContain(rule.selector);
			const properties = rule.declarations
				.split(';')
				.map((part) => part.split(':')[0].trim())
				.filter((name) => name !== '');
			expect(properties, rule.selector).toEqual(HELD[rule.selector]);
			expect(rule.declarations, rule.selector).not.toMatch(/(^|[\s;-])(max-|min-)?(width|inline-size)\s*:/);
		}
		expect(rules).toHaveLength(Object.keys(HELD).length + 1);
		expect(outsideAtRules(CSS)).not.toContain('.tt-simple');
	});

	it('the chart keeps its own 46rem cap everywhere else', () => {
		const chart = styleOf(screenSource('SimpleChart.svelte'));
		expect(rulesIn(outsideAtRules(chart)).find((rule) => rule.selector === '.tt-simple')?.declarations).toMatch(/max-width: 46rem;/);
	});

	it('the lines of text in the results, and "Before you start", stay at 46rem', () => {
		const capped = rulesIn(wide).find((rule) => rule.selector === [...TEXT_LINES, '.tt-before-again'].join(', '));
		expect(capped?.declarations).toBe('max-width: 46rem;');
	});

	it('on paper the lines of text are not capped', () => {
		expect(rulesIn(paper).find((rule) => rule.selector === TEXT_LINES.join(', '))?.declarations).toBe('max-width: none;');
	});
});
