import { describe, it, expect } from 'vitest';
import { screenSource } from '../lib/screen.js';

/**
 * Step 17 of the simple version (F97 item 3, the owner's D7, 2026-11-26): "Paying off the super
 * trail's loan" is a part of its own after the lawful statement and before the pay part, on screen
 * and on paper (`more`) and in the walk, where its box sits just above it. It is outside the held
 * part: the held part's room holds the chart, its lines and the today's-dollars line only.
 */
describe("Paying off the super trail's loan sits after the lawful statement", () => {
	const results = screenSource('Results.svelte');
	const more = /\{:else if part === 'more' && outcome\.ok\}([\s\S]*?)\{:else if part === 'walk'/.exec(results)?.[1] ?? '';
	const walk = /\{:else if part === 'walk' && outcome\.ok\}([\s\S]*?)\{\/if\}\s*<style>/.exec(results)?.[1] ?? '';
	const held = /<div data-hold>([\s\S]*?)<\/section>/.exec(results)?.[1] ?? '';

	it('in `more`: the statements, then the part, then the pay part', () => {
		const at = ['{@render statementsPart()}', 'data-block="paying-off"', '{@render payingOffPart()}', 'data-block="pay"'].map((piece) => more.indexOf(piece));
		expect(at.every((n) => n >= 0)).toBe(true);
		expect([...at].sort((a, b) => a - b)).toEqual(at);
	});

	it('in the walk: the statements, the box, the part, then the pay part', () => {
		const at = ['{@render statementsPart()}', 'data-block="paying-off"', "{@render note?.('payingOff')}", '{@render payingOffPart()}', "{@render note?.('pay')}"].map((piece) => walk.indexOf(piece));
		// The box and the part inside one block of their own, as the pay and About blocks are.
		expect(walk).toMatch(/\{#if paying\}\s*<div class="tt-block" data-block="paying-off">\s*\{@render note\?\.\('payingOff'\)\}\s*\{@render payingOffPart\(\)\}\s*<\/div>\s*\{\/if\}/);
		expect(at.every((n) => n >= 0)).toBe(true);
		expect([...at].sort((a, b) => a - b)).toEqual(at);
	});

	it('not in the held part', () => {
		expect(held.length).toBeGreaterThan(0);
		expect(held).not.toContain('payingOffPart');
		expect(held).not.toContain('paying-off');
	});

	it('drawn once in each part, and with no style attribute', () => {
		expect(more.match(/\{@render payingOffPart\(\)\}/g)).toHaveLength(1);
		expect(walk.match(/\{@render payingOffPart\(\)\}/g)).toHaveLength(1);
		expect(results).not.toMatch(/\sstyle=/);
	});
});
