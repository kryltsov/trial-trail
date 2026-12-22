import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * A blank retirement age reads "67 (left blank)" (the owner, 2026-11-21), on paper and on the
 * screen, as the assumptions table says, not "Not set". Only this field reads so: every
 * other blank field still reads "Not set", the offset cushion too, which is optional but stands for no figure. The field's own figure line (`tt-field-now`) is the line
 * that prints; the offline test `simple-chart-in-the-offline-file` reads it on paper.
 */
describe('A blank retirement age reads 67 (left blank)', () => {
	const source = screenSource('Field.svelte');

	it('the words are the assumptions table\'s', () => {
		expect(TEXT.statements.assumptions.retirementBlank('67')).toBe('67 (left blank)');
	});

	it('a blank retirement age shows them; any other blank field shows "Not set"', () => {
		expect(source).toContain('const blank = $derived(spec.id === \'retirementAge\' ? TEXT.statements.assumptions.retirementBlank(FACTS.assumedRetirementAge) : TEXT.common.notSet);');
		expect(source).toContain('const shown = $derived(value === null ? blank : show(value, spec));');
		expect(source).toContain('placeholder={blank}');
	});

	it('the figure line that shows it is printed: it is not marked to stay off paper', () => {
		const now = allTags(source).find((tag) => tag.classes.includes('tt-field-now'));
		expect(now).toBeDefined();
		expect(now!.classes).not.toContain('tt-screen');
	});
});
