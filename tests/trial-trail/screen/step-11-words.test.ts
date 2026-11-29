import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { PAGE_TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { example, ran } from '../lib/screen.js';

/**
 * The words step 11 of the simple version changed (the owner, 2026-11-23, every one NEW and approved
 * in the step's plan), each as approved, and none with a barred word, a dash or a control character:
 * - item 5: a super return under zero reads "super losing 1.5% a year after fees and tax" in the
 *   scenario (was "a super return of a loss of 1.5% a year ...");
 * - item 6: with a retirement age, the scenario's last sentence has one "and";
 * - item 7: Sam and Pete, "can be taken in any amount" (was "in one payment");
 * - item 8: the third "When super can be used" sentence gives the 4% minimum and "each full year";
 * - item 9: the limitation "Unused cap from previous years." (was "earlier");
 * - item 9a: the start-month refusal, "a month before that" (was "an earlier month");
 * - item 9b: the limitation "The start month.", without "sooner".
 */
const BARRED = /\b(recommend\w*|should|better|best|wins?|better off|earlier|sooner)\b/i;
const DASHES = /[\u2013\u2014]/;
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/;

const scenarioOf = (changes: Parameters<typeof example>[0]) => {
	const inputs = example(changes);
	return describeChart(ran(inputs).chart, inputs, 'own').scenario;
};
const limit = (id: string) => TEXT.statements.limits.groups(FACTS).flatMap((group) => group.items).find((item) => item.id === id)!;
const stories = TEXT.walk.hints.access.paragraphs[0].stories!;

const changed: [string, string][] = [
	['item 5, a loss', scenarioOf({ superReturn: -0.015 })],
	['item 6, a retirement age', scenarioOf({ retirementAge: 63 })],
	['item 7, Sam', stories[0].text],
	['item 7, Pete', stories[1].text],
	['item 8', PAGE_TEXT.before.access.items[2]],
	['item 9, title', limit('carryForward').title],
	['item 9, text', limit('carryForward').text],
	['item 9a', TEXT.problems.START_BEFORE_RULES(FACTS)],
	['item 9b', limit('startMonth').text]
];

describe("Step 11's words", () => {
	it('item 5: a super return under zero reads "super losing ..." in the scenario', () => {
		const scenario = scenarioOf({ superReturn: -0.015 });
		expect(scenario).toContain('The figures assume a loan rate of 5.4%, super losing 1.5% a year after fees and tax, and wages growing 3.7% a year.');
		expect(scenario).not.toContain('a loss of');
		expect(scenarioOf({})).toContain('a super return of 7.5% a year after fees and tax');
	});

	it('item 6: with a retirement age, one "and" in the last sentence; without, as before', () => {
		expect(scenarioOf({ retirementAge: 63 }).endsWith('The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, wages growing 3.7% a year, and a retirement age of 63.')).toBe(true);
		expect(scenarioOf({}).endsWith('The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.')).toBe(true);
	});

	it('item 7: Sam and Pete, "in any amount"', () => {
		expect(stories[0].text).toContain('The super built up to that day can be taken in any amount.');
		expect(stories[1].text).toContain('The super built up to the day Pete retired can be taken in any amount, then or later.');
		expect(stories.map((story) => story.text).join(' ')).not.toContain('one payment');
	});

	it('item 8: the 4% minimum and the 10% maximum, each full year', () => {
		expect(PAGE_TEXT.before.access.items[2]).toBe('From 60 to 64, if you keep working, a transition-to-retirement (TTR) pension pays out at least 4% and at most 10% of its balance each full year.');
	});

	it('items 9, 9a and 9b: "previous", "a month before that", and the start month without "sooner"', () => {
		expect(limit('carryForward')).toMatchObject({
			title: 'Unused cap from previous years.',
			text: 'In some cases unused cap amounts from previous years raise your cap. They are not counted, so the room shown may be smaller than the room you have.'
		});
		expect(TEXT.problems.START_BEFORE_RULES(FACTS)).toBe("This calculator's rules start on 1 July 2026. It cannot run from a month before that.");
		expect(limit('startMonth')).toMatchObject({
			title: 'The start month.',
			text: 'The first salary rise comes on the first 1 July after the month you use the calculator, so a run started in May has its first rise that July, and one started in August waits until the July after.'
		});
	});

	it.each(changed)('%s: no barred word, dash or control character', (_name, sentence) => {
		expect(sentence.length).toBeGreaterThan(10);
		expect(BARRED.test(sentence), sentence).toBe(false);
		expect(DASHES.test(sentence), sentence).toBe(false);
		expect(CONTROL.test(sentence), sentence).toBe(false);
	});
});
