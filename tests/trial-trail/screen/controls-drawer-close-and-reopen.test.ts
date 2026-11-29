import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags, hasClass, withDescendants } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';
import { BARRED, DASHES } from '../lib/words.js';

/**
 * "Close" and "Your figures" (step 8 of the simple version, the owner, 2026-11-22). "Close" is the
 * first thing in the drawer; "Your figures" is the first thing in the results column, there only
 * while the drawer is closed. Both are buttons with their words as their names, off paper. Closing
 * puts the focus on "Your figures"; opening puts it in the drawer, on "Close". The drawer is not a
 * modal: no dialog role, no aria-modal, nothing made inert, no focus kept inside it.
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const SCRIPT = /<script[^>]*>([\s\S]*?)<\/script>/.exec(SOURCE)?.[1] ?? '';
const tags = allTags(SOURCE);
const column = (name: string) => tags.find((tag) => tag.attributes['data-column'] === name)!;
const button = (block: string) => tags.find((tag) => tag.name === 'button' && tag.attributes['data-block'] === block)!;

describe('"Close" and "Your figures"', () => {
	it('the words are the brief\'s, typed once in text.ts', () => {
		expect(TEXT.drawer).toEqual({ close: 'Close', open: 'Your figures' });
		for (const text of Object.values(TEXT.drawer)) {
			expect(BARRED.test(text)).toBe(false);
			expect(DASHES.test(text)).toBe(false);
		}
		expect(SOURCE).toContain('{TEXT.drawer.close}</button>');
		expect(SOURCE).toContain('{TEXT.drawer.open}</button>');
	});

	it('"Close" is the first thing in the drawer, and off paper', () => {
		const drawer = column('controls');
		expect(drawer.attributes.id).toBe('tt-controls');
		const first = drawer.children[0];
		expect(hasClass(first, 'tt-screen')).toBe(true);
		expect(first.children[0]).toBe(button('drawer-close'));
		expect(button('drawer-close').attributes.type).toBe('button');
	});

	it('"Your figures" is the first thing in the results column, while the drawer is closed, and off paper', () => {
		const results = column('results');
		const first = results.children[0];
		expect(hasClass(first, 'tt-drawer-open')).toBe(true);
		expect(hasClass(first, 'tt-screen')).toBe(true);
		expect(first.children[0]).toBe(button('drawer-open'));
		expect(SOURCE).toMatch(/\{#if !drawerOpen\}\s*<div class="tt-drawer-open tt-screen">/);
		const open = button('drawer-open');
		expect(open.attributes.type).toBe('button');
		expect(open.attributes['aria-controls']).toBe('tt-controls');
		expect(open.attributes['aria-expanded']).toBe('false');
	});

	it('closing moves the focus to "Your figures", opening moves it to "Close"', () => {
		const close = /async function closeDrawer\(\) \{([\s\S]*?)\n\t\}/.exec(SCRIPT)?.[1] ?? '';
		const open = /async function openDrawer\(\) \{([\s\S]*?)\n\t\}/.exec(SCRIPT)?.[1] ?? '';
		// Since step 12 closing keeps the visitor's place and opening brings the drawer's top into view
		// first, so neither focus scrolls the page.
		expect(close).toMatch(/drawerOpen = false;\s*await tick\(\);[\s\S]*openButton\?\.focus\(\{ preventScroll: true \}\);$/);
		expect(open).toMatch(/drawerOpen = true;\s*await tick\(\);[\s\S]*closeButton\?\.focus\(\{ preventScroll: true \}\);$/);
		expect(SOURCE).toMatch(/<button type="button" class="tt-link" data-block="drawer-close" bind:this=\{closeButton\} onclick=\{closeDrawer\}>/);
		expect(SOURCE).toMatch(/data-block="drawer-open"[^>]*bind:this=\{openButton\} onclick=\{openDrawer\}>/);
	});

	it('the drawer is not a modal: the results stay usable beside it', () => {
		const drawer = withDescendants(column('controls'));
		for (const tag of [column('controls'), ...drawer]) {
			expect(tag.attributes.role, tag.name).not.toBe('dialog');
			expect('aria-modal' in tag.attributes, tag.name).toBe(false);
		}
		expect(/\binert\b/.test(SOURCE.replace(/<script[\s\S]*?<\/script>/, '').replace(/<style[\s\S]*?<\/style>/, ''))).toBe(false);
	});
});
