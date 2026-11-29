import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';

/**
 * Division 293 is flagged, not calculated. Its threshold is $250,000 of income plus concessional
 * contributions. Sacrificed dollars move from the first part to the second, so the test is the
 * salary plus the employer's 12%, whatever the extra amount.
 *
 * Salary $220,000, wage growth 3.7%:
 *   2026-27: 220,000 + 0.12 x 220,000 = 220,000 + 26,400.00 = $246,400.00. Under.
 *   2027-28: 228,140 + 0.12 x 228,140 = 228,140 + 27,376.80 = $255,516.80. Over.
 * With no wage growth it stays at $246,400 and is never flagged.
 */
describe('Division 293 territory is flagged, not calculated', () => {
	it('$220,000 growing 3.7% a year is flagged from 2027-28, not 2026-27', () => {
		const { flags } = run({ age: 58, salaryBeforeTax: 220_000, wageGrowth: 0.037 });
		const flag = flags.find((f) => f.code === 'DIVISION_293');
		expect(flag?.financialYear).toBe(2028);
	});

	it('the flag carries no tax amount', () => {
		const { flags } = run({ age: 58, salaryBeforeTax: 220_000, wageGrowth: 0.037 });
		expect(flags.find((f) => f.code === 'DIVISION_293')?.amount).toBeUndefined();
	});

	it('$220,000 with no wage growth is never flagged', () => {
		const { flags } = run({ age: 58, salaryBeforeTax: 220_000, wageGrowth: 0 });
		expect(flags.map((f) => f.code)).not.toContain('DIVISION_293');
	});
});
