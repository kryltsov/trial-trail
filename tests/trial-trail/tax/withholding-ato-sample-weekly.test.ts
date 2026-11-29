import { describe, it, expect } from 'vitest';
import { withheld } from '$lib/trial-trail/tax/withholding.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * The ATO's own sample data for Schedule 1 (payments from 1 July 2026): weekly earnings, and what
 * Scale 2 (tax-free threshold claimed) withholds. Every row of that column, typed in from
 * the ATO's Schedule 1 (`docs/data-sources.md`). Nothing is worked out here:
 * the answers are the ATO's.
 */
const ATO_SAMPLE: [weeklyEarnings: number, withheld: number][] = [
	[116, 0], [117, 0], [187, 0], [188, 0], [249, 0], [250, 0], [361, 0], [362, 0],
	[370, 1], [371, 1], [514, 23], [515, 23], [537, 26], [538, 27], [672, 60], [673, 60],
	[720, 68], [721, 68], [864, 94], [865, 94], [907, 108], [908, 108], [931, 116], [932, 116],
	[1134, 181], [1135, 181], [1281, 229], [1282, 229], [1844, 409], [1845, 409], [2119, 497], [2120, 497],
	[2245, 537], [2246, 537], [2490, 615], [2491, 616], [2595, 649], [2596, 649], [2652, 671], [2653, 672],
	[2736, 704], [2737, 704], [2898, 767], [2899, 768], [3302, 925], [3303, 925], [3652, 1061], [3653, 1062]
];

describe("Withholding: the ATO's weekly sample data, Scale 2", () => {
	it('has all 48 rows of the sample column', () => {
		expect(ATO_SAMPLE).toHaveLength(48);
	});

	it.each(ATO_SAMPLE)('weekly earnings of $%i have $%i withheld', (earnings, published) => {
		expect(withheld(earnings, 'weekly', RULES_2026_27)).toBe(published);
	});
});
