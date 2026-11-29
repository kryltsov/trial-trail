import { describe, it, expect } from 'vitest';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rule, Rules } from '$lib/trial-trail/rules/types.js';

/**
 * "Rules last checked" is the day by which every rule had been checked: the earliest of the rules'
 * own days (the owner, 2026-10-13, at step 2c's approval). One rule added on a later day must not
 * make the others look freshly checked. Each rule's own day is in the rules table.
 */
function checkedOn(rules: Rules, days: Partial<Record<keyof Rules, string>>): Rules {
	const copy: Record<string, unknown> = { ...rules };
	for (const [key, day] of Object.entries(days)) copy[key] = { ...(rules[key as keyof Rules] as Rule<unknown>), checked: day };
	return copy as unknown as Rules;
}

describe('"Rules last checked" is the earliest day', () => {
	it('the rules file, with the offset checked on 2 November 2026, still reads 11 October 2026', () => {
		expect(RULES_2026_27.lowIncomeSuperTaxOffset.checked).toBe('2026-11-02');
		expect(factsFrom(RULES_2026_27).rulesChecked).toBe('11 October 2026');
	});

	it('one rule checked later does not move it', () => {
		expect(factsFrom(checkedOn(RULES_2026_27, { concessionalCap: '2027-07-15' })).rulesChecked).toBe('11 October 2026');
	});

	it('it is the earliest day, not a fixed one', () => {
		const days = Object.fromEntries(
			Object.keys(RULES_2026_27)
				.filter((key) => key !== 'financialYear' && key !== 'startsOn')
				.map((key) => [key, '2027-07-20'])
		);
		const rules = checkedOn(RULES_2026_27, { ...days, medicareLevy: '2027-07-03' });
		expect(factsFrom(rules).rulesChecked).toBe('3 July 2027');
	});
});
