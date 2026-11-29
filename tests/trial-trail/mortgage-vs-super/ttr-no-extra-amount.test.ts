import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';

/**
 * Step 17 (F97 item 3): with no extra amount there is no super from it, so no A and no payment from
 * super. The screen shows no part for it (the "nothing" line says the loan ends at C).
 */
describe('Super pays the super trail loan: no extra amount', () => {
	it('no A, so nothing is worked out', () => {
		const chart = charted({ ...WORKED_EXAMPLE, extraPerYear: 0 });
		expect(chart.superCoversLoan).toBeNull();
		expect(chart.superPaysLoan).toEqual({ kind: 'noA' });
	});
});
