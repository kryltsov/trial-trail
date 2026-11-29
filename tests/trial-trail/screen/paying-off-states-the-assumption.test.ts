import { describe, it, expect } from 'vitest';
import { FACTS, factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { theWorkedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rules } from '$lib/trial-trail/rules/types.js';

/**
 * Step 17 of the simple version (F97 item 3): the TTR payments are the tool's assumption about how
 * super is drawn down (ASIC Instrument 2022/603, 7(1)(d), second exception), so the page states it
 * and explains it (7(1)(f)(iii), (g)): in "How the sums are done" (S1), in "How this calculator
 * works" with the worked example (H1), and as a limitation with its effect (L1, 7(1)(f)(ii)). All
 * NEW, approved by the owner on 2026-11-26. 60, 65, 4% and 10% are read from the rules: with the
 * rules moved to 61, 66, 5% and 12%, every one moves.
 */
const moved: Rules = {
	...RULES_2026_27,
	preservationAge: { ...RULES_2026_27.preservationAge, value: 61 },
	unrestrictedAccessAge: { ...RULES_2026_27.unrestrictedAccessAge, value: 66 },
	ttrMinimumDraw: { ...RULES_2026_27.ttrMinimumDraw, value: 0.05 },
	ttrMaximumDraw: { ...RULES_2026_27.ttrMaximumDraw, value: 0.12 }
};

// Step 21 of the simple version (approved by the owner 2026-11-28): S1 is followed by H1's sentence on
// why the maximum is used, so the preset is explained with the results.
const S1 =
	"From 60, or from the month after point ● A if that comes later, the super from the extra amount is treated as a transition-to-retirement pension paying the most the law allows, 10% of its balance, on its first day and each 1 July, each payment going on the super trail's loan. Super added after it starts counts from the next 1 July. From 65, what is still owed is paid in one payment. The maximum is used because it shows how few years super could take; any amount from 4% to 10% a year is allowed while you work, and smaller payments would take more years.";
const L1 = {
	title: 'Only the super from the extra amount pays the loan.',
	text: 'The TTR payments are worked out on the super the extra amount built, because the calculator does not ask for the rest of your super. A real TTR pension can hold all of it, so each 10% would be larger, and fewer payments could pay off the loan.'
};

const limitation = (facts: typeof FACTS) =>
	TEXT.statements.limits
		.groups(facts)
		.find((group) => group.heading === 'About super')!
		.items.find((item) => item.id === 'pensionPart')!;
const howLast = (facts: typeof FACTS) => TEXT.how.steps(theWorkedExample(), facts).at(-1)!;

describe('The TTR payments are stated and explained as an assumption', () => {
	it('"How the sums are done" states it, just before the today\'s-dollars line', () => {
		const sums = TEXT.statements.assumptions.sums(FACTS);
		expect(sums.at(-2)).toBe(S1);
		expect(sums.at(-1)!.startsWith("Amounts are brought back to today's dollars")).toBe(true);
	});

	it('a limitation in "About super" says what it leaves out, and its effect', () => {
		const item = limitation(FACTS);
		expect({ title: item.title, text: item.text }).toEqual(L1);
	});

	it('"How this calculator works" explains it with the example, and the 4% to 10% range', () => {
		const step = howLast(FACTS);
		expect(step.lead).toBe("Paying off the super trail's loan.");
		expect(step.text).toContain('The maximum is used because it shows how few years super could take; any amount from 4% to 10% a year is allowed while you work, and smaller payments would take more years.');
	});

	it('every age and share is read from the rules', () => {
		const facts = factsFrom(moved);
		expect(TEXT.statements.assumptions.sums(facts).at(-2)).toBe(S1.replace('From 60', 'From 61').replace('10%', '12%').replace('From 65', 'From 66').replace('4% to 10%', '5% to 12%'));
		expect(limitation(facts).text).toBe(L1.text.replace('10%', '12%'));
		const how = howLast(facts).text;
		expect(how).toContain('the month the example turns 61');
		expect(how).toContain('any amount from 5% to 12% a year');
	});
});
