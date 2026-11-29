import { describe, it, expect } from 'vitest';
import { allTags, hasClass } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The walk's drawer (step 5 of the simple version, 2026-11-22), rebuilt on the old walk's drawer:
 * bits-ui's dialog, which keeps the focus inside it and closes on Escape, moved to
 * the tool's outer element so it carries the tool's colours; a title, a description and a close
 * button; Back and Next as plain buttons. It is off paper, closes for printing and on a move between
 * the page's two views, and sets no style attribute, so it runs in the offline file.
 */
describe("The walk's drawer", () => {
	const source = screenSource('Explainer.svelte');
	const tags = allTags(source);
	const named = (name: string) => tags.filter((tag) => tag.name === name);

	it('is a dialog with its trigger, overlay, title and close button, moved to the tool', () => {
		// Step 13: no description, as there is no step to describe (each part has its box instead).
		for (const name of ['Dialog.Root', 'Dialog.Trigger', 'Dialog.Portal', 'Dialog.Overlay', 'Dialog.Content', 'Dialog.Title', 'Dialog.Close']) {
			expect(named(name), name).toHaveLength(1);
		}
		expect(named('Dialog.Description')).toHaveLength(0);
		expect(named('Dialog.Portal')[0].attributes.to).toBe('to={portalTo}');
		expect(screenSource('MortgageVsSuper.svelte')).toContain('<Explainer portalTo={root} />');
	});

	it("the dialog is named by the button's own words", () => {
		// Step 13: one title for the whole walk (was each step's title, until the steps went).
		expect(source).toContain('<Dialog.Title class="tt-drawer-title">{words.button}</Dialog.Title>');
	});

	it('is off paper, and marked as holding a fixed example', () => {
		expect(hasClass(tags.find((tag) => tag.attributes['data-block'] === 'explainer-start')!, 'tt-screen')).toBe(true);
		const content = named('Dialog.Content')[0];
		expect(content.classes).toContain('tt-screen');
		// `data-walk` since step 11 (was `data-example`, which the example charts' numbering also used).
		expect('data-walk' in content.attributes).toBe(true);
		expect('data-example' in content.attributes).toBe(false);
	});

	it('closes as printing starts and as the visitor moves between the two views', () => {
		expect(source).toMatch(/const paper = onPaper\(\);\s*\$effect\(\(\) => \{\s*if \(paper\(\)\) open = false;/);
		expect(source).toMatch(/const switches = onViewSwitch\(\);\s*\$effect\(\(\) => \{\s*if \(switches\(\) > 0\) open = false;/);
	});

	it('sets no style attribute', () => {
		expect(source).not.toMatch(/\sstyle=/);
	});
});
