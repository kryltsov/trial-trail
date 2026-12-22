import { describe, it, expect } from 'vitest';
import { FIELDS, FIELD_IDS, NEEDED_FIELDS, sliderRange } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { figuresSet, stillToSet, toEntered } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { blankValues } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { screenSource } from '../lib/screen.js';
import { entryWith } from '../lib/cushion-screen.js';

/**
 * The offset cushion is optional: straight after the extra amount, no default, no button and no
 * suggested amount. The results do not wait for it, so it is never in "Still to set" and never counted.
 * Left blank it reads "Not set", not the retirement age's "67 (left blank)".
 */
describe('The offset cushion is optional', () => {
	const spec = FIELDS.find((field) => field.id === 'cushion')!;

	it('it sits straight after the extra amount, among the visitor\'s own figures', () => {
		expect(FIELD_IDS[FIELD_IDS.indexOf('extraPerYear') + 1]).toBe('cushion');
		expect(spec).toMatchObject({ group: 'yours', unit: 'dollars', optional: true });
	});

	it('it starts blank, with no button and no suggested amount', () => {
		expect(blankValues().cushion).toBeNull();
		expect(spec.presets).toBeUndefined();
		expect(TEXT.fields.cushion.buttons).toBeUndefined();
		expect(sliderRange(spec, { frequency: null, preservationAge: 60, cap: 32_500, room: null })).toEqual({ min: 0, max: 200_000, step: 1000 });
	});

	it('blank or set, nothing is still to set and the count is the same', () => {
		expect(NEEDED_FIELDS.some((field) => field.id === 'cushion')).toBe(false);
		for (const cushion of [null, 0, 50_000]) {
			expect(stillToSet(entryWith(cushion))).toEqual([]);
			expect(figuresSet(entryWith(cushion))).toBe(10);
		}
	});

	it('the figure reaches the engine as typed', () => {
		expect(toEntered(entryWith(50_000)).cushion).toBe(50_000);
		expect(toEntered(entryWith(null)).cushion ?? null).toBeNull();
	});

	it('blank it reads "Not set": only the retirement age stands for a figure', () => {
		expect(screenSource('Field.svelte')).toContain("const blank = $derived(spec.id === 'retirementAge' ? TEXT.statements.assumptions.retirementBlank(FACTS.assumedRetirementAge) : TEXT.common.notSet);");
	});
});
