import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { factsFrom, ruleRows } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * The page shows every rule fixed by law with its source and the day it was checked, read from
 * the dated rules file itself. Each needs a plain name. A rule added on 1 July fails this test
 * until it has one. Step 4 of the simple version moved ASIC's assumed retirement age, 67, into the
 * rules file, so it is the nineteenth.
 */
describe('Every rule has a plain name on the page', () => {
	const ruleKeys = Object.keys(RULES_2026_27).filter((key) => key !== 'financialYear' && key !== 'startsOn');

	it('the rules file has nineteen rules', () => {
		expect(ruleKeys).toHaveLength(19);
	});

	it('every rule has a plain name, and no name is for a rule that does not exist', () => {
		expect(Object.keys(TEXT.statements.rules.names).sort()).toEqual([...ruleKeys].sort());
	});

	it('each row shows the rule\'s value, its source and the day it was checked, from the rules file', () => {
		const rows = ruleRows(RULES_2026_27, factsFrom());
		expect(rows).toHaveLength(19);
		const cap = rows.find((row) => row.key === 'concessionalCap')!;
		expect(cap).toEqual({
			key: 'concessionalCap',
			name: 'Cap on before-tax super contributions, a year',
			value: '$32,500',
			source: 'ATO, Contributions caps, last updated 11 September 2026',
			checked: '11 October 2026'
		});
		for (const row of rows) {
			expect(row.value.length, row.key).toBeGreaterThan(0);
			expect(row.source, row.key).toBe(RULES_2026_27[row.key as 'concessionalCap'].source);
		}
	});

	it('the values read as the register has them', () => {
		const value = (key: string) => ruleRows(RULES_2026_27, factsFrom()).find((row) => row.key === key)!.value;
		expect(value('superGuaranteeRate')).toBe('12%');
		expect(value('maximumContributionBase')).toBe('$270,830');
		expect(value('contributionsTax')).toBe('15%');
		expect(value('medicareLevy')).toBe('2%');
		expect(value('division293Threshold')).toBe('$250,000');
		expect(value('preservationAge')).toBe('60');
		expect(value('ttrMaximumDraw')).toBe('10%');
		expect(value('ttrMinimumDraw')).toBe('4%');
		expect(value('unrestrictedAccessAge')).toBe('65');
		expect(value('residentTaxScales')).toContain('15% above $18,200');
		expect(value('residentTaxScales')).toContain('14% above $18,200');
	});

	it('the owner, 2026-10-12: the preservation age is where super can "generally" be reached', () => {
		expect(TEXT.statements.rules.names.preservationAge).toBe('Age from which super can generally be reached');
	});

	it("the owner, 2026-11-07: the 4% row's name, with 65 read from the rules file", () => {
		expect(TEXT.statements.rules.names.ttrMinimumDraw).toBe('The least a transition-to-retirement pension has to pay in a year, under 65');
	});

	it('the heading states the year and the day the rules were last checked', () => {
		expect(TEXT.statements.rules.intro(factsFrom())).toBe('Fixed by law, so they are not fields. Rules for 2026-27, last checked 11 October 2026.');
	});
});
