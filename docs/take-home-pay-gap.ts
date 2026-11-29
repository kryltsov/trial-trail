/**
 * Take-home pay against year-end tax, 2026-27, for the Trial Trail calculator's engine.
 *
 * The calculator works back from take-home pay to salary. Take-home pay is what is left after an
 * employer withholds tax under the ATO's Schedule 1. This script prints, for a few salaries, what
 * is withheld over a year and what the tax worked out at year end is, and the gap between them.
 *
 * Every rate and coefficient below is copied from a page saved in ./raw (named beside each one).
 *
 * Run from the repo root:
 *   npx tsx docs/take-home-pay-gap.ts
 *
 * This is a measurement script. It prints figures and checks nothing.
 */

// ---------------------------------------------------------------------------------------------
// Withholding: ATO Schedule 1, payments made from 1 July 2026, Scale 2 (tax-free threshold
// claimed). raw/ato-withholding-schedule-1-from-2026-07-01.md
// ---------------------------------------------------------------------------------------------

/** [weekly earnings less than, a, b]. y = a x - b. The first band withholds nothing. */
const SCALE_2: [number, number, number][] = [
	[362, 0, 0],
	[538, 0.15, 54.3462],
	[673, 0.25, 108.2135],
	[721, 0.17, 54.3473],
	[865, 0.179, 60.8377],
	[1282, 0.3227, 185.1935],
	[2596, 0.32, 181.7319],
	[3653, 0.39, 363.4627],
	[Infinity, 0.47, 655.7704]
];

/** "Values ending in 50 cents are rounded up to the next dollar." */
const nearestDollar = (y: number) => Math.floor(y + 0.5 + 1e-9);

/** Weekly withholding for weekly earnings: whole dollars plus 99 cents, then y = ax - b. */
function withheldWeekly(earnings: number): number {
	const x = Math.floor(earnings + 1e-9) + 0.99;
	const [, a, b] = SCALE_2.find(([limit]) => x < limit)!;
	return Math.max(0, nearestDollar(a * x - b));
}
/** Fortnightly: halve, drop the cents, add 99 cents; the weekly amount times 2. */
const withheldFortnightly = (earnings: number) => withheldWeekly(Math.floor(earnings / 2 + 1e-9)) * 2;
/** Monthly: times 3, divided by 13; the weekly amount times 13, divided by 3, to the nearest dollar. */
function withheldMonthly(earnings: number): number {
	const cents = Math.round(earnings * 100);
	const adjusted = cents % 100 === 33 ? (cents + 1) / 100 : earnings;
	return nearestDollar((withheldWeekly(Math.floor((adjusted * 3) / 13 + 1e-9)) * 13) / 3);
}

// ---------------------------------------------------------------------------------------------
// Year-end tax, 2026-27. raw/ato-rules-pages-2026-10-11.md
// ---------------------------------------------------------------------------------------------

/** Resident tax rates 2026-27 (ATO, Tax rates - Australian resident). */
function incomeTax(income: number): number {
	if (income <= 18200) return 0;
	if (income <= 45000) return 0.15 * (income - 18200);
	if (income <= 135000) return 4020 + 0.3 * (income - 45000);
	if (income <= 190000) return 31020 + 0.37 * (income - 135000);
	return 51370 + 0.45 * (income - 190000);
}
/** Low income tax offset (ATO, Low income tax offset). */
function lito(income: number): number {
	if (income <= 37500) return 700;
	if (income <= 45000) return 700 - 0.05 * (income - 37500);
	if (income <= 66667) return Math.max(0, 325 - 0.015 * (income - 45000));
	return 0;
}
/**
 * Medicare levy, 2%, with the low-income thresholds for a single person. The ATO's page gives
 * these for 2025-26 and had no 2026-27 figures on 2026-10-11; Schedule 1 from 1 July 2026 uses the
 * same two figures.
 */
const MEDICARE_LOWER = 28011;
const MEDICARE_UPPER = 35013;
function medicare(income: number): number {
	if (income <= MEDICARE_LOWER) return 0;
	if (income < MEDICARE_UPPER) return 0.1 * (income - MEDICARE_LOWER);
	return 0.02 * income;
}

// ---------------------------------------------------------------------------------------------
// Print
// ---------------------------------------------------------------------------------------------

const money = (x: number) => (x < 0 ? '-' : '') + '$' + Math.abs(x).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (s: string, n: number) => s.padStart(n);
function heading(text: string) {
	console.log(`\n${text}\n${'-'.repeat(text.length)}`);
}

heading("1. The formulas against the ATO's sample data (Scale 2, weekly)");
{
	const sample: [number, number][] = [
		[362, 0], [370, 1], [538, 27], [673, 60], [721, 68], [865, 94], [1282, 229], [1844, 409], [2491, 616], [2596, 649], [3303, 925], [3653, 1062]
	];
	for (const [earnings, published] of sample) console.log(`weekly earnings ${pad(String(earnings), 5)}  ATO sample ${pad(String(published), 5)}  this script ${pad(String(withheldWeekly(earnings)), 5)}`);
}

const SALARIES = [50000, 80000, 150000];
const MORE_SALARIES = [30000, 40000, 45000, 60000, 66667, 100000, 135000, 190000, 250000];

function gapTable(salaries: number[]) {
	console.log(['salary', 'tax on income', 'less LITO', 'Medicare levy', 'year-end total', 'paid', 'withheld in year', 'take-home in year', 'withheld less year-end'].map((h) => pad(h, 18)).join(''));
	for (const salary of salaries) {
		const yearEnd = Math.max(0, incomeTax(salary) - lito(salary)) + medicare(salary);
		const ways: [string, number][] = [
			['weekly x 52', withheldWeekly(salary / 52) * 52],
			['fortnightly x 26', withheldFortnightly(salary / 26) * 26],
			['monthly x 12', withheldMonthly(salary / 12) * 12]
		];
		for (const [label, withheld] of ways) {
			console.log([money(salary), money(incomeTax(salary)), money(lito(salary)), money(medicare(salary)), money(yearEnd), label, money(withheld), money(salary - withheld), money(withheld - yearEnd)].map((c) => pad(c, 18)).join(''));
		}
	}
}

heading('2. Withheld over the year against tax worked out at year end, 2026-27');
gapTable(SALARIES);

heading('3. The same, other salaries');
gapTable(MORE_SALARIES);

heading('4. What the gap is made of');
for (const salary of [...SALARIES]) {
	const withheld = withheldMonthly(salary / 12) * 12;
	const before = incomeTax(salary) + medicare(salary);
	console.log(`${money(salary)}, paid monthly: withheld ${money(withheld)}; year-end tax before the offset ${money(before)}; withheld less that ${money(withheld - before)}; low income tax offset at year end ${money(lito(salary))}; total gap ${money(withheld - (before - lito(salary)))}.`);
}

heading('5. A pay period with one more dollar of pay');
for (const salary of SALARIES) {
	const monthly = salary / 12;
	const steps = [0, 1, 2, 3, 4, 5].map((d) => withheldMonthly(monthly + d));
	console.log(`${money(monthly)} a month: withheld ${steps.map((s) => '$' + s).join(', ')} as the monthly pay rises $1 at a time.`);
}
