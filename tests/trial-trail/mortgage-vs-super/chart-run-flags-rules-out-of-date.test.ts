import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';

/**
 * The flags the page shows come from the chart run since step 4 (F91 owed it). The rules file is
 * for 2026-27: a run that starts in July 2027 or later is flagged, because the rules used may have
 * changed; one that starts in June 2027 is not.
 */
describe('The chart run flags rules out of date', () => {
	it('from July 2027', () => {
		const { flags } = run({ today: { year: 2027, month: 7 } });
		expect(flags).toContainEqual({ code: 'RULES_OUT_OF_DATE' });
	});

	it('not in June 2027', () => {
		const { flags } = run({ today: { year: 2027, month: 6 } });
		expect(flags.map((flag) => flag.code)).not.toContain('RULES_OUT_OF_DATE');
	});
});
