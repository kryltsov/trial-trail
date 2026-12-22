import { describe, it, expect } from 'vitest';
import { FACTS, factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * "How the sums are done" states the third trail's assumptions with the results (ASIC Instrument 2022/603,
 * 7(1)(f)(iii)): the month that fills the cushion, that it is held level, and how its loan is paid.
 */
describe('The optional third trail in "How the sums are done"', () => {
	const LINE =
		'With an offset cushion entered, a third trail is worked out, the cushion trail. The extra amount goes into the offset until the new money there reaches the cushion, then into super. In the month that fills it, only what is needed goes into the offset and the rest goes into super. The cushion is held at the amount entered and is not raised for wages or prices. This trail\'s loan is paid from super by the rule in the next line, from 60, or from the month after the money in the offset and the super together reach what it still owes (point \u25CF D) if that comes later. Super pays only what is owed beyond the money in the offset, and the cushion pays the rest.';
	const sums = TEXT.statements.assumptions.sums(FACTS);

	it('every word, just before the line it points to', () => {
		expect(sums.at(-3)).toBe(LINE);
		expect(sums.at(-2)).toMatch(/^From 60, or from the month after point \u25CF A/);
	});

	it('60 is read from the rules', () => {
		const moved = factsFrom({ ...RULES_2026_27, preservationAge: { ...RULES_2026_27.preservationAge, value: 61 } });
		expect(TEXT.statements.assumptions.sums(moved).at(-3)).toBe(LINE.replace('from 60', 'from 61'));
	});

	it('the lines on every trail are true with two trails or three', () => {
		expect(sums).toContain('What goes into the offset is the extra amount less the tax it bears at year end, spread evenly over the year.');
		expect(sums).toContain("Each month, in order: loan interest on what is owed less the offset, then the repayment; then super's return for the month; then the month's new money lands, in every trail.");
		expect(sums.find((line) => line.startsWith('The extra amount is added in every trail up to the month'))).toContain('From the next month it is added in no trail.');
	});
});
