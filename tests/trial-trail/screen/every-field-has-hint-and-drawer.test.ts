import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { FIELDS, engineName } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { LOAN_RATE_PRESETS, PRICE_GROWTH_PRESET, SUPER_RETURN_PRESETS, WAGE_GROWTH_PRESET } from '$lib/trial-trail/mortgage-vs-super/presets.js';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { workedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { stringsIn } from '../lib/screen.js';

/**
 * Every field has a label, a name for the "still to set" list, a hint and a drawer (the owner,
 * 2026-10-10). An assumption's drawer carries buttons, and each button's figure is the one in
 * `presets.ts`. None of the visitor's own figures has a button: the tool applies no value the
 * visitor has not set.
 *
 * Since step 4 of the simple version (the owner, 2026-11-19) the target age is gone and the last
 * assumption is the retirement age: optional, with no button, because left blank it is the law's
 * 67 (ASIC Instrument 2022/603, "assumed retirement age").
 *
 * With the third trail there is a second optional field, the offset cushion, the last of the visitor's
 * own figures: left blank there is no third trail.
 */
describe('Every field has a hint and a drawer', () => {
	const facts = factsFrom();

	it('there are twelve fields: six of the visitor\'s own and the optional cushion, four assumptions and the optional retirement age', () => {
		// Step 4: the target age and the super balance went (the owner, 2026-11-19 and 2026-11-21).
		expect(FIELDS).toHaveLength(12);
		expect(FIELDS.filter((field) => field.group === 'yours')).toHaveLength(7);
		expect(FIELDS.filter((field) => field.group === 'yours' && !field.optional)).toHaveLength(6);
		expect(FIELDS.filter((field) => field.group === 'assumption').map((field) => field.id)).toEqual(['loanRate', 'superReturn', 'wageGrowth', 'priceGrowth', 'retirementAge']);
		expect(FIELDS.filter((field) => field.optional).map((field) => field.id)).toEqual(['cushion', 'retirementAge']);
	});

	it('the twelve are the engine\'s inputs: with all of them blank, the engine names each as missing but the two optional ones', () => {
		const outcome = runChart({ today: { year: 2026, month: 10 } });
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		const missing = outcome.problems.filter((p) => p.code === 'INPUT_MISSING').map((p) => p.field).sort();
		expect(FIELDS.filter((field) => !field.optional).map((field) => engineName(field.id)).sort()).toEqual(missing);
	});

	const forms = [...FIELDS.map((field) => [field.id, TEXT.fields[field.id]] as const), ['takeHome as a salary', TEXT.payForm.salary] as const];

	it.each(forms)('%s has a label, a short name, a hint and a drawer', (_id, words) => {
		expect(words.label.length).toBeGreaterThan(3);
		expect(words.short.length).toBeGreaterThan(3);
		expect(words.hint.length).toBeGreaterThan(10);
		const drawer = words.drawer(facts, workedExample());
		expect(drawer.length).toBeGreaterThanOrEqual(2);
		for (const paragraph of drawer) expect(paragraph.text.length).toBeGreaterThan(20);
	});

	it('each assumption\'s buttons are the figures in presets.ts', () => {
		const buttons = (id: string) => FIELDS.find((field) => field.id === id)!.presets!.map((preset) => [preset.name, preset.value]);
		const asPercent = (rate: number) => Math.round(rate * 1000) / 10;
		expect(buttons('loanRate')).toEqual([
			['low', asPercent(LOAN_RATE_PRESETS.low.value)],
			['baseline', asPercent(LOAN_RATE_PRESETS.baseline.value)],
			['high', asPercent(LOAN_RATE_PRESETS.high.value)]
		]);
		expect(buttons('superReturn')).toEqual([
			['low', asPercent(SUPER_RETURN_PRESETS.low.value)],
			['baseline', asPercent(SUPER_RETURN_PRESETS.baseline.value)],
			['high', asPercent(SUPER_RETURN_PRESETS.high.value)]
		]);
		expect(buttons('wageGrowth')).toEqual([['baseline', asPercent(WAGE_GROWTH_PRESET.value)]]);
		expect(buttons('priceGrowth')).toEqual([['baseline', asPercent(PRICE_GROWTH_PRESET.value)]]);
	});

	it('every button has the words on how it was worked out, and none of the visitor\'s own figures has a button', () => {
		for (const field of FIELDS) {
			const how = TEXT.fields[field.id].buttons;
			if (field.group === 'yours' || field.optional) {
				expect(field.presets, field.id).toBeUndefined();
				expect(how, field.id).toBeUndefined();
				continue;
			}
			for (const preset of field.presets!) {
				const words = how?.[preset.name];
				expect(words, `${field.id} ${preset.name}`).toBeTypeOf('function');
				expect(words!(facts).length).toBeGreaterThan(20);
			}
		}
	});

	it('the buttons say "use the", and never a word of advice', () => {
		expect(TEXT.common.use).toEqual({ low: 'Use the low', baseline: 'Use the baseline', high: 'Use the high' });
	});

	it('an unset field reads "Not set", and the drawer opens from "About this figure"', () => {
		expect(TEXT.common.notSet).toBe('Not set');
		expect(TEXT.common.about).toBe('About this figure');
		expect(TEXT.common.aboutFor('Loan rate')).toBe('About this figure: Loan rate');
	});

	it('no field\'s plain words are blank', () => {
		for (const text of stringsIn(TEXT.common)) expect(text.trim()).not.toBe('');
	});
});
