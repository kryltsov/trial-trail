import { describe, it, expect } from 'vitest';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * The scenario over the chart records the cushion whenever one is entered, drawn or not, and names three
 * trails with none set above another. With none it reads as it did.
 */
describe('The scenario line with a cushion', () => {
	it('names the cushion', () => {
		expect(onScreen(exampleWith(1, { cushion: 50_000 })).said.scenario).toBe(
			'You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000 on your home loan, with 25 years left. You look at putting an extra $10,000 a year before tax toward owning your home, through one of three trails, one of them with an offset cushion of $50,000. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.'
		);
	});

	it('names it when it never fills', () => {
		expect(onScreen(exampleWith(4, { cushion: 100_000 })).said.scenario).toContain('through one of three trails, one of them with an offset cushion of $100,000.');
	});

	it('at $0 it is the line it was', () => {
		expect(onScreen(exampleWith(1, { cushion: 0 })).said.scenario).toContain('through one trail or the other.');
	});
});
