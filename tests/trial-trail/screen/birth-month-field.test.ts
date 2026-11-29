import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { birthYears, FIELDS } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { birthMonthProblem, blankValues, figuresSet, missingName, problemSentences, stillToSet, toEntered, type Entry } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { allTags } from '../lib/markup.js';
import { example, screenSource } from '../lib/screen.js';

/**
 * The month and year of birth, in place of "Your age" (step 5k, the owner, 2026-11-10): two native
 * lists, the month and the year, under one label. Its words were approved with the step's plan.
 * The figure stays in the browser: neither list has a `name`, and neither sits in a <form>.
 */
const field = screenSource('BirthMonthField.svelte');
const tags = allTags(field);
const selects = tags.filter((tag) => tag.name === 'select');

describe('The month of birth field', () => {
	it('its words, as approved', () => {
		const words = TEXT.fields.birthMonth;
		expect(words.label).toBe('Month and year of birth');
		expect(words.short).toBe('your month and year of birth');
		expect(words.hint).toBe('The day is not needed. For anyone aged 18 to 59 today.');
		expect(words.drawer(FACTS).map((para) => para.text)).toEqual([
			// Step 4 of the simple version (NEW, a draft): the chart's ages and its shaded years, in place of the target age and the TTR limit.
			'From it the calculator works out your age in every month of the run, so the chart is drawn against your age, with the years from 60 to 65 shaded. A birthday counts from the first of its month, so the day you were born is not needed. So the calculator treats super as usable from the first of the month you turn 60, up to 30 days before the birthday itself.',
			'It is for people younger than 60, the age from which super can generally first be reached by someone still working. At 60 or over the choice is a different one, so the calculator takes anyone aged 18 to 59 today.'
		]);
		const lists = TEXT.birthMonth;
		expect([lists.emptyMonth, lists.emptyYear, lists.monthName, lists.yearName]).toEqual(['Month', 'Year', 'Month of birth', 'Year of birth']);
		expect(lists.months).toEqual(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);
	});

	it('the ages in its words are the rules file\'s', () => {
		const text = screenSource('text.ts');
		expect(text).toContain('For anyone aged ${FACTS.youngestAge} to ${FACTS.lastAgeBefore} today.');
		expect(text).toContain('the month you turn ${f.preservationAge}, up to 30 days');
	});

	it('is the first of the visitor\'s own figures, and has no slider', () => {
		expect(FIELDS[0]).toMatchObject({ id: 'birthMonth', group: 'yours', unit: 'month' });
		expect(field).not.toContain('Slider');
	});

	it('two native lists, month then year, under one label, each with its own name for a screen reader', () => {
		expect(selects).toHaveLength(2);
		expect(field.indexOf('id={monthId}')).toBeLessThan(field.indexOf('id={yearId}'));
		expect(field.indexOf('aria-label={words.monthName}')).toBeLessThan(field.indexOf('aria-label={words.yearName}'));
		expect(field).toContain('role="group" aria-labelledby={labelId}');
		// No <input type="month">: Safari on a computer and Firefox do not support it.
		expect(tags.some((tag) => tag.name === 'input')).toBe(false);
	});

	it('neither list has a name, and nothing is in a form: the month of birth is never sent', () => {
		for (const select of selects) expect(select.attributes.name).toBeUndefined();
		expect(tags.some((tag) => tag.name === 'form')).toBe(false);
		expect(allTags(screenSource('MortgageVsSuper.svelte')).some((tag) => tag.name === 'form')).toBe(false);
		expect(field).not.toMatch(/localStorage|sessionStorage|indexedDB|fetch\(|location/);
	});

	it('a list is 16 pixels or more, so iOS Safari does not zoom when it takes the focus', () => {
		expect(field).toContain('font-size: 1rem;');
	});
});

describe('The years the list offers', () => {
	it('in November 2026: 2008, the year someone turning 18 was born, down to 1966', () => {
		const years = birthYears({ year: 2026, month: 11 }, 60);
		expect(years[0]).toBe(2008);
		expect(years.at(-1)).toBe(1966);
		expect(years).toHaveLength(43);
		expect([...years].sort((a, b) => b - a)).toEqual(years);
	});

	it('the ends of the list hold a month the engine runs, and one it refuses', () => {
		const today = { year: 2026, month: 11 };
		const runs = (year: number, month: number) => runChart(example({ today, birthMonth: { year, month } })).ok;
		expect(runs(2008, 11)).toBe(true);
		expect(runs(2008, 12)).toBe(false);
		expect(runs(1966, 12)).toBe(true);
		expect(runs(1966, 11)).toBe(false);
	});
});

describe('The page holds the month of birth', () => {
	const entry = (birthMonth?: Entry['birthMonth']): Entry => ({ today: WORKED_EXAMPLE.today, values: blankValues(), birthMonth, frequency: null, salary: null });

	it('is still to set until both halves are chosen', () => {
		expect(stillToSet(entry())[0]).toBe('birthMonth');
		expect(stillToSet(entry({ year: 1981, month: null }))[0]).toBe('birthMonth');
		expect(stillToSet(entry({ year: null, month: 10 }))[0]).toBe('birthMonth');
		expect(stillToSet(entry({ year: 1981, month: 10 }))).not.toContain('birthMonth');
		expect(missingName('birthMonth')).toBe('your month and year of birth');
		expect(figuresSet(entry({ year: 1981, month: 10 }))).toBe(1);
	});

	it('hands the engine the month only once both halves are chosen', () => {
		expect(toEntered(entry({ year: 1981, month: null })).birthMonth).toBeNull();
		expect(toEntered(entry({ year: 1981, month: 10 })).birthMonth).toEqual({ year: 1981, month: 10 });
	});
});

describe('A month of birth the engine refuses gets the sentence for why', () => {
	const today = { year: 2026, month: 10 };
	const why = (year: number, month: number) => birthMonthProblem({ today, birthMonth: { year, month } });
	const sentence = (year: number, month: number) => {
		const given = example({ today, birthMonth: { year, month } });
		const outcome = runChart(given);
		return outcome.ok ? null : problemSentences(outcome.problems, given, FACTS);
	};

	it('after this month, under 18, or reaching 60 this month or before', () => {
		expect(why(2026, 11)).toBe('afterToday');
		expect(why(2008, 11)).toBe('under');
		expect(why(1966, 10)).toBe('over');
		expect(why(1950, 1)).toBe('over');
		expect(sentence(2026, 11)).toEqual([TEXT.birthMonth.refused.afterToday()]);
		expect(sentence(2008, 11)).toEqual([TEXT.birthMonth.refused.under(FACTS)]);
		expect(sentence(1966, 10)).toEqual([TEXT.birthMonth.refused.over(FACTS)]);
	});
});
