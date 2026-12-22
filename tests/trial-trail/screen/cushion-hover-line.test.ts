import { describe, it, expect } from 'vitest';
import { simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { spoken } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * The hover line with the third trail drawn: a shorter form, the same for all three trails, so it fits
 * four lines on a phone. Before the cushion is full the offset trail and the cushion trail are one
 * figure. After point B it is the line it was. A screen reader hears the same words without the dot.
 */
describe('The hover line with three trails, the first example with $50,000', () => {
	const { model } = onScreen(exampleWith(1, { cushion: 50_000 }));
	const at = (index: number) => simpleReadoutAt(model, index);

	it('at the start, and before the cushion is full', () => {
		expect(at(0)).toBe('Age 45, today. Super trail: $0 built, $500,000 owed. Offset trail and cushion trail: $0 built, $500,000 owed.');
		expect(at(60)).toBe('Age 50. Super trail: $46,006 built, $371,645 owed. Offset trail and cushion trail: $30,812 built, $367,319 owed.');
	});

	it('the month it is full', () => {
		expect(at(79)).toBe(
			'Age 51 and 7 months. Super trail: $62,379 built, $334,743 owed. Offset trail: $39,452 built, $327,278 owed. Cushion trail: $39,474 built, $327,278 owed. The cushion is full.'
		);
	});

	it('after it', () => {
		expect(at(120)).toBe('Age 55. Super trail: $101,082 built, $260,458 owed. Offset trail: $56,224 built, $243,473 owed. Cushion trail: $65,434 built, $245,504 owed.');
	});

	it('at D, and as a screen reader hears it', () => {
		expect(at(191)).toBe(
			'Age 60 and 11 months. Super trail: $180,437 built, $146,665 owed. Offset trail: $77,729 built, $105,308 owed. Cushion trail: $121,354 built, $119,547 owed. This is point \u25CF D.'
		);
		expect(spoken(at(191)).endsWith('owed. This is point D.')).toBe(true);
	});

	it('after B', () => {
		expect(at(240)).toBe('Age 65. Super trail still owes $77,158.');
	});
});
