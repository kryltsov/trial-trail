import { describe, it, expect } from 'vitest';
import { FIELDS, SALARY_FIELD, SPARE_FIELD, show } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { screenSource } from '../lib/screen.js';

/**
 * The top part of an "About this figure" drawer (the plan, F61 item 13, approved by the owner on
 * 2026-11-04): it stays in place while the rest scrolls, and holds the field's label in a larger
 * size beside Close and, under it, "Your figure: ..." as the field shows it, or "Your figure: not
 * set". A line closes it. Under the line, in the part that scrolls, the field's own hint is repeated,
 * then the drawer's text.
 */
describe("The drawer's top part", () => {
	const source = screenSource('Drawer.svelte');

	it('the words', () => {
		expect(TEXT.common.yourFigure('$10,000')).toBe('Your figure: $10,000');
		expect(TEXT.common.yourFigureNotSet).toBe('Your figure: not set');
	});

	it('the figure is the one the field shows, in the form the field is in', () => {
		const year = FIELDS.find((field) => field.id === 'extraPerYear')!;
		const rate = FIELDS.find((field) => field.id === 'loanRate')!;
		expect(TEXT.common.yourFigure(show(569.33, SPARE_FIELD))).toBe('Your figure: $569.33');
		expect(TEXT.common.yourFigure(show(10_000, year))).toBe('Your figure: $10,000');
		expect(TEXT.common.yourFigure(show(99_940, SALARY_FIELD))).toBe('Your figure: $99,940');
		expect(TEXT.common.yourFigure(show(5.4, rate))).toBe('Your figure: 5.4%');
		expect(source).toContain('currentShown ?? (current === null ? null : show(current, spec))');
		expect(source).toContain('shownNow === null ? TEXT.common.yourFigureNotSet : TEXT.common.yourFigure(shownNow)');
		// The month of birth holds no one number: its drawer is handed the month as the field shows it (step 5k).
		expect(TEXT.common.yourFigure('October 1981')).toBe('Your figure: October 1981');
		expect(screenSource('BirthMonthField.svelte')).toContain('currentShown={shown}');
	});

	it('the label, Close and the figure sit in the top part; the hint and the text in the part that scrolls', () => {
		const top = source.indexOf('class="tt-drawer-top"');
		const body = source.indexOf('class="tt-drawer-body"');
		expect(top).toBeGreaterThan(-1);
		expect(body).toBeGreaterThan(top);
		const topPart = source.slice(top, body);
		expect(topPart).toContain('<Dialog.Title class="tt-drawer-title">{label}</Dialog.Title>');
		expect(topPart).toContain('<Dialog.Close class="tt-drawer-close">');
		expect(topPart).toContain('{yourFigure}');
		const bodyPart = source.slice(body);
		expect(bodyPart.indexOf('{words.hint}')).toBeGreaterThan(-1);
		expect(bodyPart.indexOf('{words.hint}')).toBeLessThan(bodyPart.indexOf('<Dialog.Description'));
	});

	it('only the part under the line scrolls, and the label is larger than the text', () => {
		const rule = (name: string) => source.slice(source.indexOf(`:global(.${name}) {`)).split('}')[0];
		expect(rule('tt-drawer')).toContain('overflow: hidden');
		expect(rule('tt-drawer')).toContain('flex-direction: column');
		expect(rule('tt-drawer-top')).toContain('border-bottom: 1px solid');
		expect(rule('tt-drawer-top')).toContain('flex: none');
		expect(rule('tt-drawer-body')).toContain('overflow-y: auto');
		expect(rule('tt-drawer-title')).toContain('font-size: 1.375rem');
	});
});
