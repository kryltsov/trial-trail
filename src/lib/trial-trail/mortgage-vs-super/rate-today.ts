import type { YearMonth } from './types.js';

/**
 * The loan rate drawer's "Today's rate": the latest month the RBA has published for the average
 * rate borrowers pay, and the moves in the cash rate target since that month. One dated fact, read
 * on the RBA's own pages; every date and figure in the paragraph comes from here (the plan, F61
 * item 19).
 *
 * It is data, not part of the calculation, and not a button figure: the three loan-rate buttons
 * are fixed averages to August 2026 (`presets.ts`) and do not move with it. The pages it was read
 * from are listed in `docs/data-sources.md`.
 */
export interface CashRateMove {
	/** The day the change took effect, as YYYY-MM-DD: the table's "Effective Date". */
	effective: string;
	/** The change, as a fraction of one: 0.0025 is 0.25 percentage points. */
	change: number;
}

export interface RateToday {
	/** The latest month in RBA table F6, series FLRHOOVA. */
	month: YearMonth;
	/** That month's average rate on owner-occupier variable loans, all institutions, rounded as F6 has it. */
	rate: number;
	/** Every change in the cash rate target after that month, oldest first. */
	movesSince: CashRateMove[];
	/** The cash rate target after the last of those moves. */
	cashRateTarget: number;
	source: string;
	/** The day both pages were read, as YYYY-MM-DD. */
	checked: string;
}

export const RATE_TODAY: RateToday = {
	month: { year: 2026, month: 8 },
	rate: 0.062,
	movesSince: [
		{ effective: '2026-09-30', change: 0.0025 },
		{ effective: '2026-11-04', change: 0.0025 }
	],
	cashRateTarget: 0.0485,
	source:
		'RBA, table F6, Housing Lending Rates, series FLRHOOVA, publication date 8 October 2026; RBA, Cash Rate Target, the table of changes',
	checked: '2026-11-05'
};
