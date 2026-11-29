import { describe, it, expect } from 'vitest';
import { FACTS, factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rules } from '$lib/trial-trail/rules/types.js';

/**
 * Step 21 of the simple version (the ASIC check, NEW words approved by the owner
 * 2026-11-28): the "No access before 60." limitation said "... and from 60 only under the rules
 * above.", but since step 20 "When super can be used" is not on screen with the results, so nothing
 * above it holds those rules. It now names the conditions itself, with its ages read from the rules.
 * And no statement under the results points to rules "above" or to "When super can be used".
 */
const NEW = 'Money in super generally cannot be taken out before 60, and from 60 only under conditions the law sets, such as retiring or turning 65.';
const REST = 'Money in an offset can be taken out at any time. The figures put no dollar value on that difference.';

const moved: Rules = {
	...RULES_2026_27,
	preservationAge: { ...RULES_2026_27.preservationAge, value: 61 },
	unrestrictedAccessAge: { ...RULES_2026_27.unrestrictedAccessAge, value: 66 }
};

const noAccess = (facts: typeof FACTS) =>
	TEXT.statements.limits
		.groups(facts)
		.flatMap((group) => group.items)
		.find((item) => item.id === 'noAccess')!;

describe('"No access before 60." names the conditions, not "the rules above"', () => {
	it('says the new words, and the rest of the item is as it was', () => {
		const item = noAccess(FACTS);
		expect(item.title).toBe('No access before 60.');
		expect(item.text).toBe(`${NEW} ${REST}`);
	});

	it('its ages are read from the rules', () => {
		expect(noAccess(factsFrom(moved)).text).toBe(`${NEW.replace(/\b60\b/g, '61').replace('65', '66')} ${REST}`);
	});

	it('no limitation, assumption or rule under the results points to rules above or to "When super can be used"', () => {
		const shown = [
			...TEXT.statements.limits.groups(FACTS).flatMap((group) => [group.heading, ...group.items.flatMap((item) => [item.title, item.text])]),
			...TEXT.statements.assumptions.sums(FACTS),
			...TEXT.statements.assumptions.intro.map((para) => para.text),
			TEXT.statements.rules.intro(FACTS)
		].join('\n');
		expect(shown).not.toMatch(/rules above/i);
		expect(shown).not.toContain('When super can be used');
		expect(shown).not.toMatch(/\bset out above\b|\blisted above\b|\bsee above\b/i);
	});
});
