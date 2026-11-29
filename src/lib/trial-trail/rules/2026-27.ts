import type { Rules } from './types.js';

/**
 * The rules for 2026-27, each as it was read on its primary page.
 *
 * Every value here is in `docs/rules-register.md`, "Rules fixed by law" and "Take-home
 * pay and withholding", with the page's own words. This is the one file the 1 July update changes.
 * No calculation file holds a rule.
 */

const CHECKED = '2026-10-11';

export const RULES_2026_27: Rules = {
	financialYear: 2027,
	startsOn: { year: 2026, month: 7 },

	concessionalCap: {
		value: 32_500,
		source: 'ATO, Contributions caps, last updated 11 September 2026',
		checked: CHECKED
	},
	concessionalCapStep: {
		value: 2_500,
		source: 'Income Tax Assessment Act 1997, s 960-285(2)(b) and (7), table item 2 (AustLII)',
		checked: CHECKED
	},
	superGuaranteeRate: {
		value: 0.12,
		source: 'ATO, Super guarantee, last updated 17 April 2026',
		checked: CHECKED
	},
	maximumContributionBase: {
		value: 270_830,
		source: 'ATO, Super guarantee, last updated 17 April 2026',
		checked: CHECKED
	},
	maximumContributionBaseStep: {
		value: 10,
		source:
			'Read off the published figure: the cap x 100 / 12 is $270,833.33 and the ATO publishes $270,830. Not confirmed in the super guarantee law',
		checked: CHECKED
	},
	contributionsTax: {
		value: 0.15,
		source: 'ATO, Salary sacrificing super, last updated 21 April 2026',
		checked: CHECKED
	},

	residentTaxScales: {
		value: [
			{
				fromFinancialYear: 2027,
				brackets: [
					{ over: 18_200, rate: 0.15 },
					{ over: 45_000, rate: 0.3 },
					{ over: 135_000, rate: 0.37 },
					{ over: 190_000, rate: 0.45 }
				]
			},
			{
				fromFinancialYear: 2028,
				brackets: [
					{ over: 18_200, rate: 0.14 },
					{ over: 45_000, rate: 0.3 },
					{ over: 135_000, rate: 0.37 },
					{ over: 190_000, rate: 0.45 }
				]
			}
		],
		source:
			'ATO, Tax rates - Australian resident, last updated 13 August 2026; Income Tax Rates Act 1986, Schedule 7, Part I, clause 1 (AustLII)',
		checked: CHECKED
	},
	medicareLevy: {
		value: 0.02,
		source: 'ATO, Tax rates - Australian resident, last updated 13 August 2026',
		checked: CHECKED
	},
	medicareLevyFullFrom: {
		value: 35_013,
		source:
			'ATO, Schedule 1 - Statement of formulas for calculating amounts to be withheld, published 17 June 2026, notes on Scale 2 (the 2025-26 figure; none is published for 2026-27)',
		checked: CHECKED
	},
	lowIncomeTaxOffset: {
		value: {
			full: 700,
			firstTaperAbove: 37_500,
			firstTaperRate: 0.05,
			secondTaperAbove: 45_000,
			secondTaperAmount: 325,
			secondTaperRate: 0.015,
			nilFrom: 66_667
		},
		source: 'ATO, Low income tax offset, last updated 8 June 2026',
		checked: CHECKED
	},
	division293Threshold: {
		value: 250_000,
		source:
			'ATO, Division 293 tax on concessional contributions by high-income earners, last updated 24 August 2026',
		checked: CHECKED
	},
	lowIncomeSuperTaxOffset: {
		value: [
			{ fromFinancialYear: 2027, rate: 0.15, maximum: 500, minimum: 10, incomeLimit: 37_000 },
			// From 2027-28 the Act sets both limits by reference: the top of the lowest tax band, and
			// that x the super guarantee's 12% x 15%. These are the figures the two give.
			{ fromFinancialYear: 2028, rate: 0.15, maximum: 810, minimum: 10, incomeLimit: 45_000 }
		],
		source:
			'Superannuation (Government Co-contribution for Low Income Earners) Act 2003, ss 12C and 12E, compilation No. 28; Treasury Laws Amendment (Building a Stronger and Fairer Super System) Act 2026, Schedule 4, for 2027-28 and later (Federal Register of Legislation)',
		checked: '2026-11-02'
	},

	preservationAge: {
		value: 60,
		source: 'ATO, Payments from super, Table 12, last updated 16 September 2026',
		checked: CHECKED
	},
	ttrMaximumDraw: {
		value: 0.1,
		source: 'ATO, Transition to retirement income streams (TRIS), last updated 2 April 2025',
		checked: CHECKED
	},
	ttrMinimumDraw: {
		value: 0.04,
		source:
			'Superannuation Industry (Supervision) Regulations 1994, Schedule 7, clause 1 and the table, item 1, "Under 65" (AustLII); no reduction for 2026-27 (clauses 4A and 4B end with 2022-23); ATO, Payments from super, Table 11, last updated 16 September 2026',
		checked: '2026-11-07'
	},
	unrestrictedAccessAge: {
		value: 65,
		source: 'ATO, Conditions of release, last updated 13 October 2025',
		checked: CHECKED
	},
	// ASIC's "assumed retirement age" for a person under 67 who enters none (step 4 of the simple
	// version moved it in from beside this object, so it is a row of the page's rules table). The
	// instrument is repealed on 1 July 2027 (the register, rows 26 and 28).
	assumedRetirementAge: {
		value: 67,
		source:
			'ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603, compilation No. 1, section 4, "assumed retirement age", paragraph (b)(ii)(A)',
		checked: '2026-11-17'
	},

	withholdingScale: {
		value: [
			{ weeklyEarningsLessThan: 362, a: 0, b: 0 },
			{ weeklyEarningsLessThan: 538, a: 0.15, b: 54.3462 },
			{ weeklyEarningsLessThan: 673, a: 0.25, b: 108.2135 },
			{ weeklyEarningsLessThan: 721, a: 0.17, b: 54.3473 },
			{ weeklyEarningsLessThan: 865, a: 0.179, b: 60.8377 },
			{ weeklyEarningsLessThan: 1282, a: 0.3227, b: 185.1935 },
			{ weeklyEarningsLessThan: 2596, a: 0.32, b: 181.7319 },
			{ weeklyEarningsLessThan: 3653, a: 0.39, b: 363.4627 },
			{ weeklyEarningsLessThan: Infinity, a: 0.47, b: 655.7704 }
		],
		source:
			'ATO, Schedule 1 - Statement of formulas for calculating amounts to be withheld, published 17 June 2026, Scale 2, payments made from 1 July 2026',
		checked: CHECKED
	},
	paysPerYear: {
		value: { monthly: 12, fortnightly: 26 },
		source:
			'ATO, Schedule 1, published 17 June 2026: "this schedule is based on 26 pays" (fortnightly); monthly pay is twelve pays',
		checked: CHECKED
	}
};
