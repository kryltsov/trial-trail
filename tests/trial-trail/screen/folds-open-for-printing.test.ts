import { describe, it, expect } from 'vitest';
import { openOnPaper } from '$lib/trial-trail/mortgage-vs-super/screen/paper.js';
import { allTags } from '../lib/markup.js';
import { screenFiles, screenSource } from '../lib/screen.js';

/**
 * Every fold is opened for printing and put back as it was afterwards (step 3c's plan, B3; the
 * owner, 2026-10-12): the year-by-year table and each chart's "same figures as a table". A chart
 * on paper cannot be pointed at, so its table is the only way to read a year.
 *
 * A style rule cannot open a fold in every browser, so it is done when the browser says it is
 * about to print. The fold here is a stand-in with the one property the real one has, and the
 * window is a plain event target.
 */
describe('A fold is opened for printing', () => {
	const fold = (open: boolean) => ({ open });
	const print = (window: EventTarget) => window.dispatchEvent(new Event('beforeprint'));
	const done = (window: EventTarget) => window.dispatchEvent(new Event('afterprint'));

	it('a closed fold is open while printing, and closed again afterwards', () => {
		const window = new EventTarget();
		const node = fold(false);
		openOnPaper(node, window);
		expect(node.open).toBe(false);
		print(window);
		expect(node.open).toBe(true);
		done(window);
		expect(node.open).toBe(false);
	});

	it('a fold the visitor had open stays open', () => {
		const window = new EventTarget();
		const node = fold(true);
		openOnPaper(node, window);
		print(window);
		expect(node.open).toBe(true);
		done(window);
		expect(node.open).toBe(true);
	});

	it('printing twice, and a second "about to print" before the first is over, change nothing more', () => {
		const window = new EventTarget();
		const node = fold(false);
		openOnPaper(node, window);
		print(window);
		print(window);
		expect(node.open).toBe(true);
		done(window);
		expect(node.open).toBe(false);
		print(window);
		done(window);
		expect(node.open).toBe(false);
	});

	it('a fold opened by hand between two prints is left open by the second', () => {
		const window = new EventTarget();
		const node = fold(false);
		openOnPaper(node, window);
		print(window);
		done(window);
		node.open = true;
		print(window);
		done(window);
		expect(node.open).toBe(true);
	});

	it('once the fold is gone from the page, it is left alone', () => {
		const window = new EventTarget();
		const node = fold(false);
		const action = openOnPaper(node, window);
		action.destroy();
		print(window);
		expect(node.open).toBe(false);
	});

	it('every fold in the tool is opened this way', () => {
		const folds = screenFiles('.svelte').flatMap((name) => {
			const source = screenSource(name);
			return allTags(source)
				.filter((tag) => tag.name === 'details')
				.map(() => ({ name, opened: /<details\b[^>]*\buse:openOnPaper\b/.test(source), count: source.split('<details').length - 1, used: source.split('use:openOnPaper').length - 1 }));
		});
		// Step 4: the year table's fold went with "The run, year by year"; the $1,000 chart's table remains.
		expect(folds.map((fold) => fold.name).sort()).toEqual(['TableFold.svelte']);
		for (const each of folds) {
			expect(each.opened, each.name).toBe(true);
			expect(each.used, each.name).toBe(each.count);
		}
	});
});
