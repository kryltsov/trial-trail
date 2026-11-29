import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { payingOffWords } from '$lib/trial-trail/mortgage-vs-super/screen/paying-off.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import type { MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { charted } from '../lib/chart.js';
import { BARRED, DASHES } from '../lib/words.js';

/**
 * Step 17 of the simple version (F97 item 3): "Paying off the super trail's loan" reports dates,
 * counts and amounts for the super trail alone, and ranks nothing (the plan, section 11, first row;
 * RG 36.24). Besides the barred list, the brief bars "better off", "earlier" and "sooner", and the
 * step's plan "only just" and "already". No em or en dash. Read for every case the step's plan
 * listed, the owner's chart note (P4b) among them, the walk's new box, and the sentences that state
 * the assumption elsewhere on the page (S1, H1, L1, the shaded-years pointer).
 */
const ALSO_BARRED = /\b(better off|earlier|sooner|only just|already)\b/i;
const CASES: MortgageVsSuperInputs[] = [
	...FOUR_EXAMPLES,
	{ ...WORKED_EXAMPLE, extraPerYear: 2_000 },
	{ ...WORKED_EXAMPLE, extraPerYear: 8_000, superReturn: 0.03, loanRate: 0.08 },
	{ ...FOUR_EXAMPLES[1], loanYearsLeft: 11 },
	{ ...WORKED_EXAMPLE, loanBalance: 150_000, loanYearsLeft: 8 },
	{ ...WORKED_EXAMPLE, extraPerYear: 10 },
	{ ...WORKED_EXAMPLE, retirementAge: 60 }
];

describe("Paying off the super trail's loan ranks nothing", () => {
	const parts = CASES.map((inputs) => payingOffWords(charted(inputs), inputs)!);
	const w = TEXT.results.payingOff;
	const words = [
		...parts.flatMap((part) => [part.heading, part.opening, ...part.payments, ...part.after]),
		// The one sentence no example reaches (`atUnrestrictedThenRepayments`), with made-up figures.
		w.atUnrestrictedThenRepayments(1_000, { year: 2046, month: 10 }, { year: 2047, month: 2 }, { years: 65, months: 5 }, FACTS),
		TEXT.walk.steps.payingOff.title,
		...TEXT.walk.steps.payingOff.description,
		// S1, the new line of "How the sums are done" (the others are older and read by `no-barred-word`).
		TEXT.statements.assumptions.sums(FACTS).at(-2)!,
		// The shaded years' second paragraph, with the new pointer.
		TEXT.charts.simple.describe.intro(FACTS).at(-1)!
	];

	it('every case has its words, and the chart note is among them', () => {
		expect(parts.every((part) => part !== null)).toBe(true);
		expect(words).toContain(w.chartNote);
		expect(words.length).toBeGreaterThan(40);
	});

	it('no barred word, and none of the step\'s other barred words', () => {
		for (const text of words) {
			expect(BARRED.exec(text)?.[0], text).toBeUndefined();
			expect(ALSO_BARRED.exec(text)?.[0], text).toBeUndefined();
		}
	});

	it('no em dash or en dash', () => {
		for (const text of words) expect(DASHES.test(text), text).toBe(false);
	});

	it('the offset trail is not described in it: it is about the super trail alone', () => {
		for (const part of parts) {
			for (const text of [part.opening, ...part.payments, ...part.after]) expect(text, text).not.toMatch(/offset/i);
		}
	});
});
