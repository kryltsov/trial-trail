/**
 * The figures the screen offers on buttons. They are data, not part of the calculation: the engine
 * takes every rate as an input and applies none the visitor has not set. No calculation file
 * imports this one (`tests/rules/trial-trail-engine-stands-alone.test.ts` checks that).
 *
 * How each figure was worked out is in `docs/rules-register.md`, under the section
 * named in `source`. Rates are fractions of one: 0.054 is 5.4% a year.
 */

export interface Preset {
	value: number;
	source: string;
	/** The day the figure was worked out or checked, as YYYY-MM-DD. */
	checked: string;
}

export interface LowBaselineHigh {
	low: Preset;
	baseline: Preset;
	high: Preset;
}

export const LOAN_RATE_PRESETS: LowBaselineHigh = {
	low: {
		value: 0.043,
		source:
			'Rules register, "Loan rate": the lowest ten years in a row, February 2013 to January 2023 (RBA tables F5 and F6)',
		checked: '2026-10-11'
	},
	baseline: {
		value: 0.054,
		source:
			'Rules register, "Loan rate": the average of the 240 months from September 2006 to August 2026 (RBA tables F5 and F6)',
		checked: '2026-10-11'
	},
	high: {
		value: 0.062,
		source:
			'Rules register, "Loan rate": the highest ten years in a row, September 2006 to August 2016 (RBA tables F5 and F6)',
		checked: '2026-10-11'
	}
};

export const SUPER_RETURN_PRESETS: LowBaselineHigh = {
	low: {
		value: 0.058,
		source:
			'Rules register, "Super return": the weakest ten financial years in a row, July 2007 to June 2017, six large funds',
		checked: '2026-10-11'
	},
	baseline: {
		value: 0.075,
		source:
			'Rules register, "Super return": the compound average of the 20 financial years to June 2025, six large funds',
		checked: '2026-10-11'
	},
	high: {
		value: 0.095,
		source:
			'Rules register, "Super return": the strongest ten financial years in a row, July 2009 to June 2019, six large funds',
		checked: '2026-10-11'
	}
};

export const WAGE_GROWTH_PRESET: Preset = {
	value: 0.037,
	source:
		'ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603, compilation No. 1, section 4, "present value": r',
	checked: '2026-10-11'
};

export const PRICE_GROWTH_PRESET: Preset = {
	value: 0.025,
	source:
		'ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603, compilation No. 1, section 4, "present value": s',
	checked: '2026-10-11'
};
