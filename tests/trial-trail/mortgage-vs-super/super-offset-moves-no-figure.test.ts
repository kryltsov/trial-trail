import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rules } from '$lib/trial-trail/rules/types.js';
import { inputs } from '../lib/inputs.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * The offset is flagged, not counted (the owner, 2026-10-13): no trail figure depends on it. Each
 * of the offset's runs is made twice, with the rules as they are and with the offset's income
 * limit set to $0 so it never applies. The whole result is the same both ways, and the flags differ
 * by the offset's own flag only.
 */
const NEVER_APPLIES: Rules = {
	...RULES_2026_27,
	lowIncomeSuperTaxOffset: {
		...RULES_2026_27.lowIncomeSuperTaxOffset,
		value: RULES_2026_27.lowIncomeSuperTaxOffset.value.map((entry) => ({ ...entry, incomeLimit: 0 }))
	}
};

describe('The low income super tax offset moves no figure', () => {
	it.each(Object.entries(SUPER_OFFSET_RUNS))('%s', (_name, over) => {
		const withIt = runChart(inputs(over));
		const without = runChart(inputs(over), NEVER_APPLIES);
		if (!withIt.ok || !without.ok) throw new Error('The run was refused');

		expect(withIt.chart).toEqual(without.chart);
		expect(withIt.flags.filter((flag) => flag.code !== SUPER_OFFSET_CODE)).toEqual(without.flags);
		expect(without.flags.map((flag) => flag.code)).not.toContain(SUPER_OFFSET_CODE);
	});
});
