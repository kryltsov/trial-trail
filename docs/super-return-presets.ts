/**
 * Super-return presets for the Trial Trail mortgage-vs-super calculator.
 *
 * Reads the yearly returns in ./raw/super-fund-yearly-returns-extract.csv (taken from a harvest of
 * the funds' published returns, docs/data-sources.md says how), prints every figure quoted in the "Super return"
 * and "Wage growth and today's dollars" sections of rules-register.md, and writes
 * ./data/super-return-history.csv. It also reads the RBA files the loan-rate script reads, for
 * wage growth, prices and the loan rate's forward-looking reference.
 *
 * Run from the repo root:
 *   npx tsx docs/super-return-presets.ts
 *
 * Yearly update (each 1 July, once the funds have published the year to 30 June): add the new
 * financial year to the extract, raise LAST_FY, re-run, and copy the printed figures into the
 * register. This is a measurement script. It prints what the files say and checks nothing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = join(HERE, 'raw');
const OUT_CSV = join(HERE, 'data', 'super-return-history.csv');

// ---------------------------------------------------------------------------------------------
// The method, in one place. Change it here and every figure below follows.
// ---------------------------------------------------------------------------------------------

/** The last financial year every option in the extract has. FY2025 is the year to 30 June 2025. */
const LAST_FY = 2025;
const MAIN_YEARS = 20;
/**
 * Low and high are the lowest and highest compound average over this many years in a row. Ten
 * years, the same run length as the loan rate (owner, 2026-10-11; F8 in the plan).
 */
const RUN_YEARS = 10;
/** The run length first used, five years. Printed as an alternative, not used for the buttons. */
const FIRST_RUN_YEARS = 5;
/** ASIC's default wage growth and price inflation (Instrument 2022/603, s 4, "present value"). */
const ASIC_WAGE_GROWTH = 3.7;
const ASIC_PRICE_INFLATION = 2.5;
/** H4: Wage Price Index, year-ended change, quarterly. G1: Consumer Price Index, the same. */
const WAGES = 'GWPIYP';
const PRICES = 'GCPIAGYP';

/**
 * For the one year the harvest does not hold, the year to 30 June 2026, a published industry
 * median was compared in research not in this repository. No figure is reproduced here.
 */

/** Forward-looking references set beside the past average. Per cent a year. Sources in the register. */
const MONEYSMART = [
	['Conservative', 4.9],
	['Moderate', 5.7],
	['Balanced', 6.1],
	['Growth', 6.4],
	['High Growth', 6.8]
] as const;
/**
 * The range the page quotes for four large funds' own long-term targets for their default option,
 * at ASIC's 2.5% inflation, per cent a year. It comes from funds' published return targets, which
 * are not reproduced here.
 */
const TARGETS_RANGE = { low: 5.6, high: 6.5 } as const;

// ---------------------------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------------------------

function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (quoted) {
			if (ch === '"' && text[i + 1] === '"') {
				cell += '"';
				i++;
			} else if (ch === '"') quoted = false;
			else cell += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === ',') {
			row.push(cell);
			cell = '';
		} else if (ch === '\n') {
			row.push(cell);
			rows.push(row);
			row = [];
			cell = '';
		} else if (ch !== '\r') cell += ch;
	}
	if (cell !== '' || row.length) {
		row.push(cell);
		rows.push(row);
	}
	return rows;
}

interface Option {
	id: string;
	fund: string;
	option: string;
	harvested: string;
	url: string;
	returns: Map<number, number>; // financial year -> per cent
}

const options: Option[] = [];
for (const r of parseCsv(readFileSync(join(RAW, 'super-fund-yearly-returns-extract.csv'), 'utf8')).slice(1)) {
	if (r.length < 7) continue;
	let o = options.find((x) => x.id === r[0]);
	if (!o) {
		o = { id: r[0], fund: r[1], option: r[2], harvested: r[5], url: r[6], returns: new Map() };
		options.push(o);
	}
	o.returns.set(Number(r[3]), Number(r[4]));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** '31-Jan-1959' or '31/07/2019' -> '1959-01'. Anything else -> null. */
function toMonth(date: string): string | null {
	let m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(date);
	if (m) {
		const idx = MONTHS.indexOf(m[2]);
		return idx < 0 ? null : `${m[3]}-${String(idx + 1).padStart(2, '0')}`;
	}
	m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date);
	return m ? `${m[3]}-${m[2].padStart(2, '0')}` : null;
}
/** One series from an RBA statistical-table CSV: month 'YYYY-MM' -> value. */
function rbaSeries(file: string, id: string): Map<string, number> {
	const rows = parseCsv(readFileSync(join(RAW, file), 'utf8').replace(/^﻿/, ''));
	const col = (rows.find((r) => r[0] === 'Series ID') ?? []).indexOf(id);
	const out = new Map<string, number>();
	for (const r of rows) {
		const month = toMonth(r[0] ?? '');
		if (month && r[col] !== undefined && r[col] !== '' && Number.isFinite(Number(r[col]))) out.set(month, Number(r[col]));
	}
	return out;
}

// ---------------------------------------------------------------------------------------------
// Sums
// ---------------------------------------------------------------------------------------------

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
function median(v: number[]): number {
	const s = [...v].sort((a, b) => a - b);
	const h = s.length / 2;
	return s.length % 2 ? s[Math.floor(h)] : (s[h - 1] + s[h]) / 2;
}
/** The one flat yearly rate that turns $1 into the same amount as the yearly returns did. */
const compound = (v: number[]) => (Math.pow(v.reduce((a, r) => a * (1 + r / 100), 1), 1 / v.length) - 1) * 100;
const growthOf = (v: number[]) => v.reduce((a, r) => a * (1 + r / 100), 1);
function percentile(v: number[], p: number): number {
	const s = [...v].sort((a, b) => a - b);
	const k = (s.length - 1) * p;
	const lo = Math.floor(k);
	const hi = Math.min(lo + 1, s.length - 1);
	return s[lo] + (s[hi] - s[lo]) * (k - lo);
}

interface Run {
	value: number;
	plain: number;
	from: number;
	to: number;
}
/** The lowest and highest compound average over `length` years in a row. */
function runs(years: number[], v: number[], length: number): { low: Run; high: Run } | null {
	if (v.length < length) return null;
	let low: Run | null = null;
	let high: Run | null = null;
	for (let i = 0; i + length <= v.length; i++) {
		const slice = v.slice(i, i + length);
		const run = { value: compound(slice), plain: mean(slice), from: years[i], to: years[i + length - 1] };
		if (!low || run.value < low.value) low = run;
		if (!high || run.value > high.value) high = run;
	}
	return { low: low!, high: high! };
}

/** Rounded to one decimal place, halves up. The buttons show this. */
const button = (x: number) => (Math.round(x * 10 + 1e-9) / 10).toFixed(1);
const f2 = (x: number) => x.toFixed(2);
const f3 = (x: number) => x.toFixed(3);
/** One decimal place, without the minus sign a rounded zero can carry. */
const d1 = (x: number) => x.toFixed(1).replace(/^-0\.0$/, '0.0');
const fy = (y: number) => `FY${y}`;
const span = (from: number, to: number) => `${fy(from)} to ${fy(to)} (July ${from - 1} to June ${to})`;

function line(...cells: (string | number)[]) {
	console.log(cells.join('  '));
}
function heading(text: string) {
	console.log(`\n${text}\n${'-'.repeat(text.length)}`);
}

const yearsEnding = (last: number, count: number) => Array.from({ length: count }, (_, i) => last - count + 1 + i);
/** The plain average across the options of each year's return. */
const averageOf = (opts: Option[], years: number[]) => years.map((y) => mean(opts.map((o) => o.returns.get(y)!)));
const medianOf = (opts: Option[], years: number[]) => years.map((y) => median(opts.map((o) => o.returns.get(y)!)));

function threeFigures(years: number[], v: number[], runYears = RUN_YEARS) {
	const r = runs(years, v, runYears);
	return { low: r?.low ?? null, base: compound(v), plain: mean(v), high: r?.high ?? null };
}
function row(label: string, years: number[], v: number[], runYears = RUN_YEARS) {
	const t = threeFigures(years, v, runYears);
	line(
		label.padEnd(62),
		(t.low ? button(t.low.value) : '-').padStart(5),
		button(t.base).padStart(8),
		(t.high ? button(t.high.value) : '-').padStart(5),
		`| ${t.low ? f3(t.low.value) : '-'} ${f3(t.base)} ${t.high ? f3(t.high.value) : '-'}`,
		t.low ? `| ${fy(t.low.from)}-${fy(t.low.to)}; ${fy(t.high!.from)}-${fy(t.high!.to)}` : ''
	);
}

// ---------------------------------------------------------------------------------------------
// 1. The options
// ---------------------------------------------------------------------------------------------

heading('1. The options in the extract');
for (const o of options) {
	const ys = [...o.returns.keys()].sort((a, b) => a - b);
	line(o.fund.padEnd(32), o.option.padEnd(18), `${fy(ys[0])} to ${fy(ys[ys.length - 1])}`, `${ys.length} years`, `| harvested ${o.harvested}`, `| ${o.url}`);
}

const main = yearsEnding(LAST_FY, MAIN_YEARS);
const mainAvg = averageOf(options, main);
const mainMed = medianOf(options, main);

heading(`2. Yearly returns, ${span(main[0], LAST_FY)}, per cent`);
line('year  ', ...options.map((o) => o.id.slice(0, 9).padStart(9)), '  average', '   median', '   lowest', '  highest');
main.forEach((y, i) => {
	const v = options.map((o) => o.returns.get(y)!);
	line(fy(y), ...v.map((x) => f2(x).padStart(9)), f2(mainAvg[i]).padStart(9), f2(mainMed[i]).padStart(9), f2(Math.min(...v)).padStart(9), f2(Math.max(...v)).padStart(9));
});
{
	const spread = main.map((y) => {
		const v = options.map((o) => o.returns.get(y)!);
		return Math.max(...v) - Math.min(...v);
	});
	line(`Gap between the highest and lowest option in a year: average ${f2(mean(spread))}, largest ${f2(Math.max(...spread))} (${fy(main[spread.indexOf(Math.max(...spread))])}).`);
	line(`Years in which the average was below zero: ${main.filter((_, i) => mainAvg[i] < 0).map(fy).join(', ')}.`);
}

// ---------------------------------------------------------------------------------------------
// 3. The three figures
// ---------------------------------------------------------------------------------------------

const chosen = threeFigures(main, mainAvg);
const first = threeFigures(main, mainAvg, FIRST_RUN_YEARS);
const lowB = Number(button(chosen.low!.value));
const baseB = Number(button(chosen.base));
const highB = Number(button(chosen.high!.value));
/** The 240 monthly loan rates the loan-rate script wrote, and their months ('YYYY-MM'). */
const loanRows = parseCsv(readFileSync(join(HERE, 'data', 'loan-rate-history.csv'), 'utf8')).slice(1).filter((r) => r.length >= 2);
const loanRates = loanRows.map((r) => Number(r[1]));
const loanMonths = loanRows.map((r) => r[0]);

heading(`3. The three figures: the average of the ${options.length} options, ${MAIN_YEARS} years, ${span(main[0], LAST_FY)}`);
line('Low     ', button(chosen.low!.value), `(${f3(chosen.low!.value)})`, `lowest ${RUN_YEARS}-year compound average, ${span(chosen.low!.from, chosen.low!.to)}`);
line('Baseline', button(chosen.base), `(${f3(chosen.base)})`, `compound average of all ${MAIN_YEARS} years`);
line('High    ', button(chosen.high!.value), `(${f3(chosen.high!.value)})`, `highest ${RUN_YEARS}-year compound average, ${span(chosen.high!.from, chosen.high!.to)}`);
line(`On the buttons: low to high is ${d1(highB - lowB)} wide; the low is ${d1(baseB - lowB)} below the baseline and the high ${d1(highB - baseB)} above it.`);
line(`The first figures, ${FIRST_RUN_YEARS} years in a row: low ${button(first.low!.value)} (${f3(first.low!.value)}), ${span(first.low!.from, first.low!.to)}; high ${button(first.high!.value)} (${f3(first.high!.value)}), ${span(first.high!.from, first.high!.to)}; ${d1(Number(button(first.high!.value)) - Number(button(first.low!.value)))} wide.`);
{
	const slice = (r: Run) => mainAvg.slice(main.indexOf(r.from), main.indexOf(r.to) + 1);
	for (const [label, r] of [['Low run', chosen.low!], ['High run', chosen.high!], [`First low run (${FIRST_RUN_YEARS} years)`, first.low!]] as const) line(`${label}, ${fy(r.from)}-${fy(r.to)}, year by year:`, slice(r).map(f2).join(', '));
	const inLow = (y: number) => y >= chosen.low!.from && y <= chosen.low!.to;
	const inHigh = (y: number) => y >= chosen.high!.from && y <= chosen.high!.to;
	const both = main.filter((y) => inLow(y) && inHigh(y));
	line(`Years in both runs: ${both.length}${both.length ? ` (${fy(both[0])} to ${fy(both[both.length - 1])})` : ''}. Only in the low run: ${main.filter((y) => inLow(y) && !inHigh(y)).map(fy).join(', ') || 'none'}. Only in the high run: ${main.filter((y) => inHigh(y) && !inLow(y)).map(fy).join(', ') || 'none'}.`);
	// The super years beside the loan-rate window.
	const from = `${main[0] - 1}-07`;
	const to = `${LAST_FY}-06`;
	const monthsBetween = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5)) - Number(a.slice(5));
	const lastLoan = loanMonths[loanMonths.length - 1];
	line(`The super years, ${from} to ${to}, share ${loanMonths.filter((m) => m >= from && m <= to).length} of the loan window's ${loanMonths.length} months (${loanMonths[0]} to ${lastLoan}). They start ${monthsBetween(from, loanMonths[0])} months before it and end ${monthsBetween(to, lastLoan)} months before it.`);
}

// ---------------------------------------------------------------------------------------------
// 4. Plain average against compound average
// ---------------------------------------------------------------------------------------------

heading('4. Plain average against compound average');
{
	const show = (label: string, v: number[]) => {
		const end = growthOf(v);
		line(label.padEnd(34), `plain ${f3(mean(v))}`, `compound ${f3(compound(v))}`, `gap ${f2(mean(v) - compound(v))}`, `| $1 became $${end.toFixed(4)} ($${end.toFixed(2)})`, `| $1 at the plain average, held flat: $${Math.pow(1 + mean(v) / 100, v.length).toFixed(4)} ($${Math.pow(1 + mean(v) / 100, v.length).toFixed(2)})`);
	};
	show(`all ${MAIN_YEARS} years`, mainAvg);
	const slice = (r: Run) => mainAvg.slice(main.indexOf(r.from), main.indexOf(r.to) + 1);
	show(`low run, ${fy(chosen.low!.from)}-${fy(chosen.low!.to)}`, slice(chosen.low!));
	show(`high run, ${fy(chosen.high!.from)}-${fy(chosen.high!.to)}`, slice(chosen.high!));
	const byPlain = (() => {
		let low: Run | null = null;
		let high: Run | null = null;
		for (let i = 0; i + RUN_YEARS <= mainAvg.length; i++) {
			const s = mainAvg.slice(i, i + RUN_YEARS);
			const run = { value: mean(s), plain: mean(s), from: main[i], to: main[i + RUN_YEARS - 1] };
			if (!low || run.value < low.value) low = run;
			if (!high || run.value > high.value) high = run;
		}
		return { low: low!, high: high! };
	})();
	line(`The three figures on the plain average instead: low ${button(byPlain.low.value)} (${f3(byPlain.low.value)}, ${fy(byPlain.low.from)}-${fy(byPlain.low.to)}), baseline ${button(mean(mainAvg))} (${f3(mean(mainAvg))}), high ${button(byPlain.high.value)} (${f3(byPlain.high.value)}, ${fy(byPlain.high.from)}-${fy(byPlain.high.to)}).`);

	// The same question for the loan rate: 240 monthly rates, interest charged monthly.
	const loan = loanRates;
	const flat = (Math.pow(loan.reduce((a, r) => a * (1 + r / 1200), 1), 1 / loan.length) - 1) * 1200;
	line(`Loan rate, ${loan.length} months: plain average ${f3(mean(loan))}; the one flat rate that charges the same compounded interest ${f3(flat)}; gap ${(mean(loan) - flat).toFixed(4)}.`);
}

// ---------------------------------------------------------------------------------------------
// 5. Other ways to pick low and high
// ---------------------------------------------------------------------------------------------

heading(`5. Other ways to pick low and high (${MAIN_YEARS} years, the average of the ${options.length} options)`);
{
	const iMin = mainAvg.indexOf(Math.min(...mainAvg));
	const iMax = mainAvg.indexOf(Math.max(...mainAvg));
	const out = (label: string, low: number, high: number, note: string) =>
		line(label.padEnd(64), button(low).padStart(5), button(high).padStart(5), `width ${(Number(button(high)) - Number(button(low))).toFixed(1)}`.padEnd(10), `| ${f3(low)} ${f3(high)}`, `| ${note}`);
	line('candidate'.padEnd(64), '  low', ' high');
	out('lowest and highest single year', mainAvg[iMin], mainAvg[iMax], `${fy(main[iMin])}, ${fy(main[iMax])}`);
	out('10th and 90th percentile of years', percentile(mainAvg, 0.1), percentile(mainAvg, 0.9), '');
	for (const n of [3, 5, 7, 10, 15]) {
		const r = runs(main, mainAvg, n)!;
		const tag = n === RUN_YEARS ? ' (chosen)' : n === FIRST_RUN_YEARS ? ' (the first figures)' : '';
		out(`lowest and highest ${n}-year compound average${tag}`, r.low.value, r.high.value, `${fy(r.low.from)}-${fy(r.low.to)}; ${fy(r.high.from)}-${fy(r.high.to)}`);
	}
	line(`Years at or below the low button: ${mainAvg.filter((r) => r <= lowB).length} of ${mainAvg.length}. Years at or above the high button: ${mainAvg.filter((r) => r >= highB).length} of ${mainAvg.length}. Years in between: ${mainAvg.filter((r) => r > lowB && r < highB).length}.`);
	line(`Every ${RUN_YEARS}-year compound average in the window (${mainAvg.length - RUN_YEARS + 1} of them), in order of first year:`);
	for (let i = 0; i + RUN_YEARS <= mainAvg.length; i++) line(`  ${fy(main[i])}-${fy(main[i + RUN_YEARS - 1])}`, f2(compound(mainAvg.slice(i, i + RUN_YEARS))).padStart(6));
}

// ---------------------------------------------------------------------------------------------
// 6. Other windows and other ways to combine the options
// ---------------------------------------------------------------------------------------------

heading('6. Other windows and other ways to combine the options');
line('what'.padEnd(62), '  low', 'baseline', ' high', '| unrounded', '| low run; high run');
row(`chosen: average of ${options.length} options, ${fy(main[0])}-${fy(LAST_FY)}`, main, mainAvg);
row(`the first figures: the same, ${FIRST_RUN_YEARS} years in a row`, main, mainAvg, FIRST_RUN_YEARS);
row(`median of the ${options.length} options, same years`, main, mainMed);
for (const o of options) row(`${o.fund}, ${o.option}, alone`, main, main.map((y) => o.returns.get(y)!));
for (const n of [10, 15]) {
	const ys = yearsEnding(LAST_FY, n);
	row(`average of ${options.length} options, ${n} years, ${fy(ys[0])}-${fy(LAST_FY)}`, ys, averageOf(options, ys));
}
{
	// The longest window every option covers.
	const first = Math.max(...options.map((o) => Math.min(...o.returns.keys())));
	const ys = yearsEnding(LAST_FY, LAST_FY - first + 1);
	row(`average of ${options.length} options, ${ys.length} years, ${fy(first)}-${fy(LAST_FY)}`, ys, averageOf(options, ys));
	// Longer windows, on the options that reach back that far.
	for (const n of [25, 30]) {
		const long = yearsEnding(LAST_FY, n);
		const have = options.filter((o) => long.every((y) => o.returns.has(y)));
		if (have.length) row(`average of ${have.length} options (${have.map((o) => o.id).join(', ')}), ${n} years`, long, averageOf(have, long));
	}
	// The 19 years that overlap the loan-rate window.
	const y19 = yearsEnding(LAST_FY, MAIN_YEARS - 1);
	row(`average of ${options.length} options, 19 years, ${fy(y19[0])}-${fy(LAST_FY)}`, y19, averageOf(options, y19));
}

// ---------------------------------------------------------------------------------------------
// 7. Wage growth and prices over the same years, and the lifted figures
// ---------------------------------------------------------------------------------------------

heading('7. Wage growth and prices over the same years');
const wages = rbaSeries('h4-data.csv', WAGES);
const prices = rbaSeries('g1-data.csv', PRICES);
/** Year-ended growth at each quarter-end inside the financial years, averaged (the loan-rate script's method). */
function growthIn(series: Map<string, number>, fromFy: number, toFy: number) {
	const from = `${fromFy - 1}-07`;
	const to = `${toFy}-06`;
	const qs = [...series.keys()].filter((q) => q >= from && q <= to).sort();
	return { value: mean(qs.map((q) => series.get(q)!)), quarters: qs.length, from: qs[0], to: qs[qs.length - 1] };
}
const wageMain = growthIn(wages, main[0], LAST_FY);
const priceMain = growthIn(prices, main[0], LAST_FY);
{
	const periods: [string, number, number, number][] = [
		[`the ${MAIN_YEARS} years`, main[0], LAST_FY, chosen.base],
		[`the low ${RUN_YEARS} years`, chosen.low!.from, chosen.low!.to, chosen.low!.value],
		[`the high ${RUN_YEARS} years`, chosen.high!.from, chosen.high!.to, chosen.high!.value],
		[`first low, ${FIRST_RUN_YEARS} years`, first.low!.from, first.low!.to, first.low!.value],
		[`first high, ${FIRST_RUN_YEARS} years`, first.high!.from, first.high!.to, first.high!.value]
	];
	line('period'.padEnd(20), 'years'.padEnd(15), 'quarters', 'return', ' wages', 'return less wages', 'prices', 'return less prices');
	for (const [label, from, to, ret] of periods) {
		const w = growthIn(wages, from, to);
		const p = growthIn(prices, from, to);
		line(label.padEnd(20), `${fy(from)}-${fy(to)}`.padEnd(15), String(w.quarters).padStart(8), f2(ret).padStart(6), f2(w.value).padStart(6), f2(ret - w.value).padStart(17), f2(p.value).padStart(6), f2(ret - p.value).padStart(18));
	}
	const lift = ASIC_WAGE_GROWTH - wageMain.value;
	line(`Wage growth over the ${MAIN_YEARS} years (${wageMain.from} to ${wageMain.to}, ${wageMain.quarters} quarters): ${f2(wageMain.value)}. Prices: ${f2(priceMain.value)}.`);
	line(`As published: low ${button(chosen.low!.value)}, baseline ${button(chosen.base)}, high ${button(chosen.high!.value)}.`);
	line(`Lifted by ${f2(lift)} (${ASIC_WAGE_GROWTH} less ${f2(wageMain.value)}): low ${button(chosen.low!.value + lift)}, baseline ${button(chosen.base + lift)}, high ${button(chosen.high!.value + lift)} | ${f3(chosen.low!.value + lift)} ${f3(chosen.base + lift)} ${f3(chosen.high!.value + lift)}`);
	// The same lift worked out over the loan-rate window instead (September 2006 to August 2026).
	const loanQs = [...wages.keys()].filter((q) => q >= '2006-09' && q <= '2026-08');
	const loanLift = ASIC_WAGE_GROWTH - mean(loanQs.map((q) => wages.get(q)!));
	line(`Lifted by ${f2(loanLift)} instead (wage growth over the loan-rate window, ${loanQs.length} quarters): low ${button(chosen.low!.value + loanLift)}, baseline ${button(chosen.base + loanLift)}, high ${button(chosen.high!.value + loanLift)} | ${f3(chosen.low!.value + loanLift)} ${f3(chosen.base + loanLift)} ${f3(chosen.high!.value + loanLift)}`);
	const b = [lowB, baseB, highB];
	line(`Each button less ${ASIC_WAGE_GROWTH} wage growth: ${b.map((x) => d1(x - ASIC_WAGE_GROWTH)).join(', ')}. Less ${ASIC_PRICE_INFLATION} inflation: ${b.map((x) => d1(x - ASIC_PRICE_INFLATION)).join(', ')}.`);
	line(`The first low, ${button(first.low!.value)}, less ${ASIC_WAGE_GROWTH} wage growth: ${d1(Number(button(first.low!.value)) - ASIC_WAGE_GROWTH)}. Less ${ASIC_PRICE_INFLATION} inflation: ${d1(Number(button(first.low!.value)) - ASIC_PRICE_INFLATION)}.`);
	// The two baselines side by side, as recorded and lifted. Each rate's own lift.
	const loanBase = mean(loanRates);
	line(`Super baseline less loan baseline. As recorded: ${button(chosen.base)} less ${button(loanBase)} = ${d1(baseB - Number(button(loanBase)))} (${f3(chosen.base)} less ${f3(loanBase)} = ${f2(chosen.base - loanBase)}). Lifted: ${button(chosen.base + lift)} less ${button(loanBase + loanLift)} = ${d1(Number(button(chosen.base + lift)) - Number(button(loanBase + loanLift)))}.`);
	line(`Each lifted figure less ${ASIC_WAGE_GROWTH} wage growth: ${[chosen.low!.value, chosen.base, chosen.high!.value].map((x) => d1(Number(button(x + lift)) - ASIC_WAGE_GROWTH)).join(', ')}.`);
}

// ---------------------------------------------------------------------------------------------
// 8. Forward-looking references
// ---------------------------------------------------------------------------------------------

heading('8. Forward-looking references beside the baseline');
{
	line(`Baseline ${f2(chosen.base)}; less prices over the same years (${f2(priceMain.value)}): ${f2(chosen.base - priceMain.value)} above inflation.`);
	line(`Funds' published return targets, the range the page quotes (at ${ASIC_PRICE_INFLATION} inflation): ${TARGETS_RANGE.low.toFixed(1)} to ${TARGETS_RANGE.high.toFixed(1)}.`);
	line("Moneysmart superannuation calculator, default returns ('net of tax and net of investment fees'):");
	for (const [name, r] of MONEYSMART) line('  ' + name.padEnd(14), r.toFixed(1), `| baseline less this: ${f2(chosen.base - r)}`);

	// Each button beside the same references.
	const targets = [TARGETS_RANGE.low, TARGETS_RANGE.high];
	line('Each button less each reference:');
	for (const [name, b] of [['Low', lowB], ['Baseline', baseB], ['High', highB]] as const)
		line('  ' + `${name} ${b.toFixed(1)}`.padEnd(14), `| the targets' highest ${d1(b - Math.max(...targets))}, lowest ${d1(b - Math.min(...targets))}`, `| Moneysmart: ${MONEYSMART.map(([n, r]) => `${n} ${d1(b - r)}`).join(', ')}`, `| ${ASIC_PRICE_INFLATION} inflation ${d1(b - ASIC_PRICE_INFLATION)}`);
	line(`Lifted baseline ${button(chosen.base + (ASIC_WAGE_GROWTH - wageMain.value))} less Moneysmart: ${MONEYSMART.map(([n, r]) => `${n} ${d1(Number(button(chosen.base + (ASIC_WAGE_GROWTH - wageMain.value))) - r)}`).join(', ')}.`);

	// The loan rate's forward-looking reference, worked out as loan-rate-presets.ts does in its
	// section 8: the average of the RBA's neutral-rate estimates plus the last 12 months' gap
	// between the rate borrowers paid and the cash rate target.
	const paid = rbaSeries('f6-data.csv', 'FLRHOOVA');
	const cash = rbaSeries('f1.1-data.csv', 'FIRMMCRT');
	const last12 = [...paid.keys()].sort().slice(-12);
	const gap = mean(last12.map((m) => paid.get(m)! - cash.get(m)!));
	const neutral = parseCsv(readFileSync(join(RAW, 'rba-speech-2026-03-26-graph3-nominal-neutral-rate.csv'), 'utf8'));
	const full = neutral.slice(1).filter((r) => r.length === neutral[0].length && r.slice(1).every((c) => c !== ''));
	const loanMiddle = mean(full[full.length - 1].slice(1).map(Number)) + gap;
	const loanBase = mean(loanRates);
	const balanced = MONEYSMART.find(([n]) => n === 'Balanced')![1];
	line('The two rates side by side, past and forward-looking:');
	line(`  the past 20 years: super baseline ${button(chosen.base)} less loan baseline ${button(loanBase)} = ${d1(baseB - Number(button(loanBase)))}`);
	line(`  forward-looking: the loan rate's reference is ${f2(loanMiddle)} (neutral estimates' average plus the gap of ${last12[0]} to ${last12[last12.length - 1]}, ${f2(gap)})`);
	line(`  Moneysmart Balanced ${balanced.toFixed(1)} less ${f2(loanMiddle)} = ${f2(balanced - loanMiddle)}; the targets' range ${TARGETS_RANGE.low.toFixed(1)} to ${TARGETS_RANGE.high.toFixed(1)} less ${f2(loanMiddle)} = ${f2(TARGETS_RANGE.low - loanMiddle)} to ${f2(TARGETS_RANGE.high - loanMiddle)}`);
}

// ---------------------------------------------------------------------------------------------
// 9. A check of the extract against a figure a fund published
// ---------------------------------------------------------------------------------------------

heading('9. The extract against a published 20-year figure');
{
	const art = options.find((o) => o.id === 'australian_retirement_trust')!;
	const ys = yearsEnding(2024, 20);
	const v = ys.map((y) => art.returns.get(y)!);
	line(`${art.fund}, ${art.option}, ${fy(ys[0])} to ${fy(2024)}: plain average ${f2(mean(v))}, compound average ${f2(compound(v))}.`);
	line("Compare by hand with the 20-year figure in the fund's own Investment Guide (not reproduced here).");
}

// ---------------------------------------------------------------------------------------------
// The CSV the page's chart draws
// ---------------------------------------------------------------------------------------------

const csv = ['financial_year,year_ended,average_return_pct,median_return_pct,options', ...main.map((y, i) => `${y},${y}-06-30,${mainAvg[i].toFixed(2)},${mainMed[i].toFixed(2)},${options.length}`)].join('\n') + '\n';
writeFileSync(OUT_CSV, csv);
heading('10. Written');
console.log(`${OUT_CSV}: ${main.length} rows, ${fy(main[0])} to ${fy(LAST_FY)}`);
