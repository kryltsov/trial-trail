/**
 * What a dated rules file holds. Every rule carries where it was read and the day it was checked,
 * so the page can show both and the 1 July update is one file.
 *
 * A financial year is named by the year it ends in: 2027 is 2026-27 (1 July 2026 to 30 June 2027).
 */

export interface Rule<T> {
	value: T;
	/** The page or section of the Act the value was read on. */
	source: string;
	/** The day the source was opened and the value checked against it, as YYYY-MM-DD. */
	checked: string;
}

/** One step of the resident rates: `rate` on each dollar of taxable income over `over`. */
export interface TaxBracket {
	over: number;
	rate: number;
}

/** The resident rates that apply from one financial year until the next entry takes over. */
export interface TaxScale {
	fromFinancialYear: number;
	brackets: TaxBracket[];
}

/** The low income tax offset: a full amount, then two tapers, then nil. */
export interface LowIncomeTaxOffset {
	full: number;
	/** Above this the offset falls by `firstTaperRate` for each dollar. */
	firstTaperAbove: number;
	firstTaperRate: number;
	/** Above this the offset is `secondTaperAmount`, falling by `secondTaperRate` for each dollar. */
	secondTaperAbove: number;
	secondTaperAmount: number;
	secondTaperRate: number;
	nilFrom: number;
}

/**
 * The low income super tax offset as it stands from one financial year until the next entry takes
 * over: `rate` of the year's before-tax contributions, no less than `minimum` and no more than
 * `maximum`, for a person whose income is not above `incomeLimit`.
 */
export interface LowIncomeSuperTaxOffset {
	fromFinancialYear: number;
	rate: number;
	maximum: number;
	minimum: number;
	incomeLimit: number;
}

/** One row of a withholding scale: for weekly earnings under the limit, withhold a x - b. */
export interface WithholdingBand {
	weeklyEarningsLessThan: number;
	a: number;
	b: number;
}

export interface Rules {
	/** The financial year these rules were checked for. */
	financialYear: number;
	/** The first month the rules apply to. */
	startsOn: { year: number; month: number };

	concessionalCap: Rule<number>;
	/** The cap moves only in whole multiples of this, rounded down. */
	concessionalCapStep: Rule<number>;
	superGuaranteeRate: Rule<number>;
	/** The pay above which an employer need not pay the super guarantee. */
	maximumContributionBase: Rule<number>;
	maximumContributionBaseStep: Rule<number>;
	contributionsTax: Rule<number>;

	residentTaxScales: Rule<TaxScale[]>;
	medicareLevy: Rule<number>;
	/** Taxable income from which the full levy applies. Below it the law reduces the levy. */
	medicareLevyFullFrom: Rule<number>;
	lowIncomeTaxOffset: Rule<LowIncomeTaxOffset>;
	division293Threshold: Rule<number>;
	/** Paid into super after the year ends. Flagged, not worked into either trail. */
	lowIncomeSuperTaxOffset: Rule<LowIncomeSuperTaxOffset[]>;

	preservationAge: Rule<number>;
	/** The share of a transition-to-retirement pension that may be drawn in a year. */
	ttrMaximumDraw: Rule<number>;
	/**
	 * The share of a pension's balance that has to be paid out in a year, for a person under 65 (the
	 * age the page reads as `unrestrictedAccessAge`). Quoted on the page only: the calculator always
	 * draws the maximum.
	 */
	ttrMinimumDraw: Rule<number>;
	/** The age from which super can be drawn with no condition and no yearly limit. */
	unrestrictedAccessAge: Rule<number>;
	/**
	 * The age today's dollars switch from wage growth to prices at when the visitor enters no
	 * retirement age: ASIC Instrument 2022/603's "assumed retirement age" for a person under 67.
	 */
	assumedRetirementAge: Rule<number>;

	/** Withholding for an employee who has claimed the tax-free threshold (Scale 2). */
	withholdingScale: Rule<WithholdingBand[]>;
	paysPerYear: Rule<{ monthly: number; fortnightly: number }>;
}
