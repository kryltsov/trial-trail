import { describe, it, expect } from 'vitest';
import { assumptionRows } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { entryWith } from '../lib/cushion-screen.js';

/**
 * The assumptions table gives the month and year of birth as the field does, "October 1981". It gave "1",
 * the mark the page keeps for "this field is set". Only half set, or not at all, it reads "Not set".
 */
describe('The month of birth in the assumptions table', () => {
	const row = (birthMonth: { year: number | null; month: number | null }) =>
		assumptionRows({ ...entryWith(null), birthMonth }).find((one) => one.name === 'Month and year of birth');

	it('is the month and the year', () => {
		expect(row({ year: 1981, month: 10 })).toEqual({ name: 'Month and year of birth', value: 'October 1981', kind: 'Your input' });
		expect(row({ year: 1976, month: 1 })?.value).toBe('January 1976');
	});

	it('reads "Not set" until both are chosen', () => {
		expect(row({ year: 1981, month: null })?.value).toBe('Not set');
		expect(row({ year: null, month: null })?.value).toBe('Not set');
	});
});
