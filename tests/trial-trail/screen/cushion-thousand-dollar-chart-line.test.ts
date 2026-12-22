import { describe, it, expect } from 'vitest';
import { headStartCushion } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { charted } from '../lib/chart.js';
import { exampleWith } from '../lib/cushion-screen.js';
import { screenSource } from '../lib/screen.js';

/** The line under the two bars of the $1,000 chart: which row the cushion trail follows, and when. */
describe('The $1,000 chart names the row the cushion trail follows', () => {
	const line = (inputs: Parameters<typeof charted>[0]) => headStartCushion(charted(inputs));

	it('drawn: the offset row, then the super row', () => {
		expect(line(exampleWith(1, { cushion: 50_000 }))).toBe("Cushion trail: the offset trail's row until the cushion is full, then the super trail's row.");
	});

	it('not full before point B: the offset row up to there', () => {
		expect(line(exampleWith(4, { cushion: 100_000 }))).toBe("Cushion trail: the offset trail's row up to point \u25CF B.");
	});

	it('no cushion, or $0: no line', () => {
		expect(line(exampleWith(1, {}))).toBeNull();
		expect(line(exampleWith(1, { cushion: 0 }))).toBeNull();
	});

	it('it sits after the bars and before the table', () => {
		const source = screenSource('HeadStart.svelte');
		expect(source.indexOf('{#if cushion}')).toBeGreaterThan(source.indexOf('{/each}'));
		expect(source.indexOf('{#if cushion}')).toBeLessThan(source.indexOf('<TableFold'));
	});
});
