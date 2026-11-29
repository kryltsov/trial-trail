/**
 * Loan-rate presets for the Trial Trail mortgage-vs-super calculator.
 *
 * Reads the RBA files in ./raw exactly as downloaded, prints every figure quoted in the
 * "Loan rate" section of rules-register.md, and writes ./data/loan-rate-history.csv.
 *
 * Run from the repo root:
 *   npx tsx docs/loan-rate-presets.ts
 *
 * Yearly update (each 1 July): download fresh copies of the files listed in docs/data-sources.md,
 * re-run, and copy the printed figures into the register. This is a measurement script. It
 * prints what the files say and checks nothing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = join(HERE, 'raw');
const OUT_CSV = join(HERE, 'data', 'loan-rate-history.csv');

// ---------------------------------------------------------------------------------------------
// The method, in one place. Change it here and every figure below follows.
// ---------------------------------------------------------------------------------------------

/** F6: average rate paid on outstanding owner-occupier variable loans, all institutions. */
const PAID = 'FLRHOOVA';
/** F6: the same, for loans funded in the month. Printed beside today's rate, not used in the sums. */
const PAID_NEW = 'FLRHOFVA';
/** F5: average outstanding variable rate, securitised owner-occupier principal-and-interest loans. */
const SECURITISED = 'FILRSAVOPI';
/** F5: banks' discounted variable indicator rate, owner-occupier. */
const DISCOUNTED = 'FILRHLBVD';
/** F5: banks' standard variable indicator rate, owner-occupier. */
const STANDARD = 'FILRHLBVS';
/** F1.1: cash rate target, monthly average. */
const CASH = 'FIRMMCRT';
/** H4: Wage Price Index, year-ended change, quarterly. Printed for comparison, not used in the sums. */
const WAGES = 'GWPIYP';
/** G1: Consumer Price Index, all groups, year-ended change, quarterly. Printed for comparison. */
const PRICES = 'GCPIAGYP';

/** A rate paid is used wherever one is published; an indicator rate only before that. */
const SPLICE_ORDER = [PAID, SECURITISED, DISCOUNTED, STANDARD];

const MAIN_YEARS = 20;
const ALL_YEARS = [10, 15, 20, 25, 30];
/**
 * Low and high are the lowest and highest average over this many months in a row. Ten years, the
 * same run length as the super return (owner, 2026-10-11; F8 in the plan).
 */
const RUN_MONTHS = 120;
/** The run length first used, five years. Printed as an alternative, not used for the buttons. */
const FIRST_RUN_MONTHS = 60;
/** ASIC's default wage growth and price inflation (Instrument 2022/603, s 4, "present value"). */
const ASIC_WAGE_GROWTH = 3.7;
const ASIC_PRICE_INFLATION = 2.5;
/** Months of the latest cash-rate gap used for the forward-looking reference. */
const SPREAD_MONTHS = 12;

// ---------------------------------------------------------------------------------------------
// Reading the RBA's CSV layout
// ---------------------------------------------------------------------------------------------

type Series = Map<string, number>; // month 'YYYY-MM' -> per cent per annum

interface Table {
	file: string;
	heading: string;
	series: Map<string, Series>;
	titles: Map<string, string>;
	sources: Map<string, string>;
	published: Map<string, string>;
}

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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '31-Jan-1959' (F5) or '31/07/2019' (F6, F1.1) -> '1959-01'. Anything else -> null. */
function toMonth(date: string): string | null {
	let m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(date);
	if (m) {
		const idx = MONTHS.indexOf(m[2]);
		return idx < 0 ? null : `${m[3]}-${String(idx + 1).padStart(2, '0')}`;
	}
	m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date);
	return m ? `${m[3]}-${m[2].padStart(2, '0')}` : null;
}

function loadTable(file: string): Table {
	const text = readFileSync(join(RAW, file), 'utf8').replace(/^﻿/, '');
	const rows = parseCsv(text);
	const find = (label: string) => rows.find((r) => r[0] === label) ?? [];
	const ids = find('Series ID');
	const table: Table = {
		file,
		heading: rows[0][0],
		series: new Map(),
		titles: new Map(),
		sources: new Map(),
		published: new Map()
	};
	ids.forEach((id, col) => {
		if (col === 0 || !id) return;
		table.series.set(id, new Map());
		table.titles.set(id, find('Title')[col] ?? '');
		table.sources.set(id, find('Source')[col] ?? '');
		table.published.set(id, find('Publication date')[col] ?? '');
	});
	for (const r of rows) {
		const month = toMonth(r[0] ?? '');
		if (!month) continue;
		ids.forEach((id, col) => {
			if (col === 0 || !id || r[col] === undefined || r[col] === '') return;
			const value = Number(r[col]);
			if (Number.isFinite(value)) table.series.get(id)!.set(month, value);
		});
	}
	return table;
}

// ---------------------------------------------------------------------------------------------
// Sums
// ---------------------------------------------------------------------------------------------

function monthsEnding(end: string, count: number): string[] {
	let [y, m] = end.split('-').map(Number);
	const out: string[] = [];
	for (let i = 0; i < count; i++) {
		out.push(`${y}-${String(m).padStart(2, '0')}`);
		m--;
		if (m === 0) {
			y--;
			m = 12;
		}
	}
	return out.reverse();
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/** Percentile with straight-line interpolation between the two nearest ranked months. */
function percentile(v: number[], p: number): number {
	const s = [...v].sort((a, b) => a - b);
	const k = (s.length - 1) * p;
	const lo = Math.floor(k);
	const hi = Math.min(lo + 1, s.length - 1);
	return s[lo] + (s[hi] - s[lo]) * (k - lo);
}

interface Run {
	value: number;
	from: string;
	to: string;
}

/** The lowest and highest average over `length` months in a row. */
function runs(months: string[], v: number[], length: number): { low: Run; high: Run } | null {
	if (v.length < length) return null;
	let low: Run | null = null;
	let high: Run | null = null;
	for (let i = 0; i + length <= v.length; i++) {
		const value = mean(v.slice(i, i + length));
		const run = { value, from: months[i], to: months[i + length - 1] };
		if (!low || value < low.value) low = run;
		if (!high || value > high.value) high = run;
	}
	return { low: low!, high: high! };
}

/** Rounded to one decimal place, halves up. The buttons show this. */
const button = (x: number) => (Math.round(x * 10 + 1e-9) / 10).toFixed(1);
const f2 = (x: number) => x.toFixed(2);
const f3 = (x: number) => x.toFixed(3);
const signed = (x: number) => (x >= 0 ? '+' : '') + x.toFixed(2);

function line(...cells: (string | number)[]) {
	console.log(cells.join('  '));
}
function heading(text: string) {
	console.log(`\n${text}\n${'-'.repeat(text.length)}`);
}

// ---------------------------------------------------------------------------------------------
// Load
// ---------------------------------------------------------------------------------------------

const f5 = loadTable('f5-data.csv');
const f6 = loadTable('f6-data.csv');
const f11 = loadTable('f1.1-data.csv');
const h4 = loadTable('h4-data.csv');
const g1 = loadTable('g1-data.csv');
const tables = [f5, f6, f11, h4, g1];

function get(id: string): Series {
	for (const t of tables) if (t.series.has(id)) return t.series.get(id)!;
	throw new Error(`Series ${id} is not in the raw files`);
}
function tableOf(id: string): Table {
	return tables.find((t) => t.series.has(id))!;
}
const span = (s: Series) => {
	const keys = [...s.keys()].sort();
	return { first: keys[0], last: keys[keys.length - 1], count: keys.length };
};

heading('1. The files and the series');
for (const id of [PAID, PAID_NEW, SECURITISED, DISCOUNTED, STANDARD, CASH, WAGES, PRICES]) {
	const t = tableOf(id);
	const s = span(get(id));
	line(id.padEnd(11), `${s.first} to ${s.last}`, `${s.count} ${id === WAGES || id === PRICES ? 'quarters' : 'months'}`, `| ${t.file}`, `| published ${t.published.get(id)}`, `| source: ${t.sources.get(id)}`);
	line(' '.repeat(11), t.titles.get(id)!);
}

// ---------------------------------------------------------------------------------------------
// The joined series
// ---------------------------------------------------------------------------------------------

type Pick = { rate: number; id: string };
type Rule = (month: string) => Pick | null;

const spliceOf =
	(order: string[]): Rule =>
	(month) => {
		for (const id of order) {
			const rate = get(id).get(month);
			if (rate !== undefined) return { rate, id };
		}
		return null;
	};

const chosen = spliceOf(SPLICE_ORDER);
const latest = span(get(PAID)).last;

function window(rule: Rule, years: number) {
	const months = monthsEnding(latest, years * 12);
	const picks = months.map((m) => rule(m));
	const have = picks.every((p) => p !== null);
	return { months, picks: picks as Pick[], have };
}

function describe(months: string[], v: number[]) {
	const iMin = v.indexOf(Math.min(...v));
	const iMax = v.indexOf(Math.max(...v));
	return {
		mean: mean(v),
		min: { value: v[iMin], month: months[iMin] },
		max: { value: v[iMax], month: months[iMax] },
		p10: percentile(v, 0.1),
		p90: percentile(v, 0.9),
		run: runs(months, v, RUN_MONTHS),
		first: runs(months, v, FIRST_RUN_MONTHS)
	};
}

heading('2. Where the series join');
{
	const disc = get(DISCOUNTED);
	const sec = get(SECURITISED);
	const paid = get(PAID);

	console.log(`Join A. ${DISCOUNTED} (indicator) gives way to ${SECURITISED} (rate paid) from ${span(sec).first}.`);
	console.log('Every month both exist:');
	line('month  ', 'indicator', 'paid ', 'indicator - paid');
	const bothA = [...sec.keys()].filter((m) => disc.has(m)).sort();
	for (const m of bothA) line(m, f2(disc.get(m)!).padStart(9), f2(sec.get(m)!), signed(disc.get(m)! - sec.get(m)!));
	const first12 = bothA.slice(0, 12).map((m) => disc.get(m)! - sec.get(m)!);
	console.log(`First 12 months: average gap ${signed(mean(first12))}, largest ${signed(first12.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)))}`);

	console.log(`\nJoin B. ${SECURITISED} gives way to ${PAID} from ${span(paid).first}.`);
	console.log('Every month both exist:');
	line('month  ', SECURITISED, PAID, 'difference');
	const bothB = [...sec.keys()].filter((m) => paid.has(m)).sort();
	for (const m of bothB) line(m, f2(sec.get(m)!).padStart(10), f2(paid.get(m)!).padStart(8), signed(sec.get(m)! - paid.get(m)!));

	const bothC = [...paid.keys()].filter((m) => disc.has(m)).sort();
	const gapC = bothC.map((m) => disc.get(m)! - paid.get(m)!);
	console.log(`\nFor comparison: ${DISCOUNTED} (indicator) against ${PAID} (paid), ${bothC[0]} to ${bothC[bothC.length - 1]}, ${bothC.length} months.`);
	console.log(`Indicator above paid by ${f2(gapC[0])} in ${bothC[0]}; average ${f2(mean(gapC))}; smallest ${f2(Math.min(...gapC))}; largest ${f2(Math.max(...gapC))}.`);

	const std = get(STANDARD);
	const bothD = [...disc.keys()].filter((m) => std.has(m)).sort();
	console.log(`\n${STANDARD} (standard) above ${DISCOUNTED} (discounted): ${f2(std.get(bothD[0])! - disc.get(bothD[0])!)} in ${bothD[0]}, ${f2(std.get(latest)! - disc.get(latest)!)} in ${latest}.`);
}

// ---------------------------------------------------------------------------------------------
// The figures
// ---------------------------------------------------------------------------------------------

const main = window(chosen, MAIN_YEARS);
const mainRates = main.picks.map((p) => p.rate);
const mainStats = describe(main.months, mainRates);

heading(`3. The three figures: ${MAIN_YEARS} years, ${main.months[0]} to ${latest}, ${main.months.length} months`);
{
	const counts = new Map<string, number>();
	for (const p of main.picks) counts.set(p.id, (counts.get(p.id) ?? 0) + 1);
	for (const id of SPLICE_ORDER) {
		if (!counts.has(id)) continue;
		const ms = main.months.filter((_, i) => main.picks[i].id === id);
		line(id.padEnd(11), `${ms[0]} to ${ms[ms.length - 1]}`, `${counts.get(id)} months`);
	}
	const r = mainStats.run!;
	console.log('');
	line('Low     ', button(r.low.value), `(${f3(r.low.value)})`, `lowest ${RUN_MONTHS}-month average, ${r.low.from} to ${r.low.to}`);
	line('Baseline', button(mainStats.mean), `(${f3(mainStats.mean)})`, `average of all ${main.months.length} months, each counted once`);
	line('High    ', button(r.high.value), `(${f3(r.high.value)})`, `highest ${RUN_MONTHS}-month average, ${r.high.from} to ${r.high.to}`);
	const lowB = Number(button(r.low.value));
	const baseB = Number(button(mainStats.mean));
	const highB = Number(button(r.high.value));
	line(`On the buttons: low to high is ${(highB - lowB).toFixed(1)} wide; the low is ${(baseB - lowB).toFixed(1)} below the baseline and the high ${(highB - baseB).toFixed(1)} above it.`);
	// Which series each run's months come from.
	for (const [label, run] of [['Low run ', r.low], ['High run', r.high]] as const) {
		const ids = main.picks.filter((_, i) => main.months[i] >= run.from && main.months[i] <= run.to).map((p) => p.id);
		line(label, `${run.from} to ${run.to}:`, SPLICE_ORDER.filter((id) => ids.includes(id)).map((id) => `${id} ${ids.filter((x) => x === id).length} months`).join(', '));
	}
	const shared = main.months.filter((m) => m >= r.low.from && m <= r.low.to && m >= r.high.from && m <= r.high.to);
	line(`Months in both runs: ${shared.length}${shared.length ? ` (${shared[0]} to ${shared[shared.length - 1]})` : ''}.`);
}

heading("4. Today's rate");
{
	const paid = get(PAID);
	const paidNew = get(PAID_NEW);
	const cash = get(CASH);
	line(PAID, latest, paid.get(latest)!.toFixed(1), `| published ${f6.published.get(PAID)}`);
	line(PAID_NEW, latest, paidNew.get(latest)!.toFixed(1), '(loans funded in the month)');
	line(CASH, latest, f2(cash.get(latest)!), '(monthly average of the cash rate target)');
	const lastCash = span(cash).last;
	if (lastCash !== latest) line(CASH, lastCash, f2(cash.get(lastCash)!), `| published ${f11.published.get(CASH)}`);
	const high = mainStats.run!.high.value;
	line(`The high button, ${button(high)} (${f3(high)}), less today's rate, ${paid.get(latest)!.toFixed(1)}: ${(Number(button(high)) - paid.get(latest)!).toFixed(1)}.`);
}

heading('5. Other windows, same method');
line('years', 'from   ', 'months', 'baseline', '  low', ' high', '| unrounded', '| months from each series', '| low run; high run');
for (const years of ALL_YEARS) {
	const w = window(chosen, years);
	const s = describe(w.months, w.picks.map((p) => p.rate));
	const counts = SPLICE_ORDER.map((id) => `${id} ${w.picks.filter((p) => p.id === id).length}`).join(', ');
	line(
		String(years).padStart(5),
		w.months[0],
		String(w.months.length).padStart(6),
		button(s.mean).padStart(8),
		button(s.run!.low.value).padStart(5),
		button(s.run!.high.value).padStart(5),
		`| ${f3(s.run!.low.value)} ${f3(s.mean)} ${f3(s.run!.high.value)}`,
		`| ${counts}`,
		`| ${s.run!.low.from} to ${s.run!.low.to}; ${s.run!.high.from} to ${s.run!.high.to}`
	);
}
{
	// Before June 2004 only the standard indicator exists. Its first gap to the discounted
	// indicator, taken off every earlier month, shows how much that moves the long windows.
	const std = get(STANDARD);
	const disc = get(DISCOUNTED);
	const firstDisc = span(disc).first;
	const gap = std.get(firstDisc)! - disc.get(firstDisc)!;
	const shifted: Rule = (m) => {
		const p = chosen(m);
		return p && p.id === STANDARD ? { rate: p.rate - gap, id: p.id } : p;
	};
	console.log(`\nThe same, with ${f2(gap)} (the ${firstDisc} gap between standard and discounted) taken off each ${STANDARD} month:`);
	for (const years of ALL_YEARS.filter((y) => y > MAIN_YEARS)) {
		const w = window(shifted, years);
		const s = describe(w.months, w.picks.map((p) => p.rate));
		line(String(years).padStart(5), w.months[0], button(s.mean).padStart(8), button(s.run!.low.value).padStart(5), button(s.run!.high.value).padStart(5), `| ${f3(s.run!.low.value)} ${f3(s.mean)} ${f3(s.run!.high.value)}`, `| ${s.run!.low.from} to ${s.run!.low.to}; ${s.run!.high.from} to ${s.run!.high.to}`);
	}
}
{
	// The shorter windows hold few runs of this length. How many there are, and how many months
	// in each window are at or above the main window's high button.
	const highB = Number(button(mainStats.run!.high.value));
	for (const years of ALL_YEARS.filter((y) => y < MAIN_YEARS)) {
		const w = window(chosen, years);
		const n = w.picks.filter((p) => p.rate >= highB).length;
		const count = w.months.length - RUN_MONTHS + 1;
		console.log(`The ${years}-year window: ${count} run${count === 1 ? '' : 's'} of ${RUN_MONTHS} months; ${n} of its ${w.months.length} months at or above ${highB.toFixed(1)}.`);
	}
	// The longest window with no indicator month: every month in it is a rate paid.
	const i0 = main.picks.findIndex((p) => p.id !== DISCOUNTED && p.id !== STANDARD);
	const ms = main.months.slice(i0);
	const s = describe(ms, mainRates.slice(i0));
	console.log(`A window with no indicator month (source row "${f5.sources.get(DISCOUNTED)}") can start no earlier than ${ms[0]}: ${ms.length} months, low ${button(s.run!.low.value)}, baseline ${button(s.mean)}, high ${button(s.run!.high.value)} | ${f3(s.run!.low.value)} ${f3(s.mean)} ${f3(s.run!.high.value)} | ${s.run!.low.from} to ${s.run!.low.to}; ${s.run!.high.from} to ${s.run!.high.to}`);
}

heading(`6. Other ways to pick low and high (${MAIN_YEARS} years, the chosen series)`);
{
	const s = mainStats;
	const row = (label: string, low: number, high: number, note: string) =>
		line(label.padEnd(58), button(low).padStart(4), button(high).padStart(5), `width ${(Number(button(high)) - Number(button(low))).toFixed(1)}`.padEnd(10), `| ${f3(low)} ${f3(high)}`, `| ${note}`);
	line('candidate'.padEnd(58), ' low', ' high');
	row('lowest and highest single month', s.min.value, s.max.value, `${s.min.month}, ${s.max.month}`);
	row('10th and 90th percentile of months', s.p10, s.p90, '');
	row(`lowest and highest ${FIRST_RUN_MONTHS}-month average (the first figures)`, s.first!.low.value, s.first!.high.value, `${s.first!.low.from} to ${s.first!.low.to}; ${s.first!.high.from} to ${s.first!.high.to}`);
	row(`lowest and highest ${RUN_MONTHS}-month average (chosen)`, s.run!.low.value, s.run!.high.value, `${s.run!.low.from} to ${s.run!.low.to}; ${s.run!.high.from} to ${s.run!.high.to}`);
	const lowB = Number(button(s.run!.low.value));
	const highB = Number(button(s.run!.high.value));
	const below = mainRates.filter((r) => r <= lowB).length;
	const above = mainRates.filter((r) => r >= highB).length;
	console.log(`Months at or below the low button: ${below} of ${mainRates.length}. Months at or above the high button: ${above} of ${mainRates.length}.`);
	/** The longest unbroken run of months that pass the test. */
	const spell = (test: (r: number) => boolean) => {
		let best = { length: 0, from: '', to: '' };
		let start = -1;
		mainRates.forEach((r, i) => {
			if (!test(r)) {
				start = -1;
				return;
			}
			if (start < 0) start = i;
			if (i - start + 1 > best.length) best = { length: i - start + 1, from: main.months[start], to: main.months[i] };
		});
		return best;
	};
	const spellLow = spell((r) => r <= lowB);
	const spellHigh = spell((r) => r >= highB);
	console.log(`Longest unbroken spell at or below the low button: ${spellLow.length} months, ${spellLow.from} to ${spellLow.to}. At or above the high button: ${spellHigh.length} months, ${spellHigh.from} to ${spellHigh.to}.`);
	const atMin = spell((r) => r === s.min.value);
	const AFTER = 9;
	const iMax = main.months.indexOf(s.max.month);
	console.log(`The lowest month's rate, ${f2(s.min.value)}, held for ${atMin.length} months in a row (${atMin.from} to ${atMin.to}). ${AFTER} months after the highest month (${s.max.month}, ${f2(s.max.value)}) the rate was ${f2(mainRates[iMax + AFTER])} (${main.months[iMax + AFTER]}).`);
	console.log(`Runs of ${RUN_MONTHS} months inside the window: ${mainRates.length - RUN_MONTHS + 1}.`);
}

heading(`7. Other ways to join the series (${MAIN_YEARS} years)`);
{
	const disc = get(DISCOUNTED);
	const paid = get(PAID);
	const joinMonth = span(paid).first;
	const stepAtJoin = disc.get(joinMonth)! - paid.get(joinMonth)!;
	const variants: [string, Rule][] = [
		['chosen: paid rate where published, indicator before', chosen],
		[`two parts: ${DISCOUNTED} then ${PAID}, as published`, spliceOf([PAID, DISCOUNTED])],
		[`two parts, ${DISCOUNTED} lowered by its ${joinMonth} gap (${f2(stepAtJoin)})`, (m) => (paid.has(m) ? { rate: paid.get(m)!, id: PAID } : disc.has(m) ? { rate: disc.get(m)! - stepAtJoin, id: DISCOUNTED } : null)],
		[`${DISCOUNTED} alone (discounted indicator)`, spliceOf([DISCOUNTED])],
		[`${STANDARD} alone (standard indicator)`, spliceOf([STANDARD])]
	];
	line('series'.padEnd(62), 'baseline', '  low', ' high', '| unrounded', '| low run; high run');
	for (const [label, rule] of variants) {
		const w = window(rule, MAIN_YEARS);
		const s = describe(w.months, w.picks.map((p) => p.rate));
		line(label.padEnd(62), button(s.mean).padStart(8), button(s.run!.low.value).padStart(5), button(s.run!.high.value).padStart(5), `| ${f3(s.run!.low.value)} ${f3(s.mean)} ${f3(s.run!.high.value)}`, `| ${s.run!.low.from} to ${s.run!.low.to}; ${s.run!.high.from} to ${s.run!.high.to}`);
	}
}

/**
 * ASIC's default wage growth less the wage growth recorded in the window. Lifting each figure by
 * this is the adjustment RG 276.207 describes. Printed, not applied: neither rate is lifted
 * (owner, 2026-10-11; F2 in the plan).
 */
const wagesInWindow = [...get(WAGES).entries()].filter(([q]) => q >= main.months[0] && q <= latest).map(([, v]) => v);
const wageLift = ASIC_WAGE_GROWTH - mean(wagesInWindow);

heading('8. The gap between the loan rate and the cash rate target');
{
	const cash = get(CASH);
	const paid = get(PAID);
	const paidMonths = [...paid.keys()].sort();
	const gaps = paidMonths.map((m) => paid.get(m)! - cash.get(m)!);
	const recent = gaps.slice(-SPREAD_MONTHS);
	line(`${PAID} minus ${CASH}:`);
	line(`  ${latest}: ${f2(gaps[gaps.length - 1])}`);
	line(`  last ${SPREAD_MONTHS} months (${paidMonths[paidMonths.length - SPREAD_MONTHS]} to ${latest}): average ${f2(mean(recent))}`);
	line(`  all ${paidMonths.length} months of ${PAID}: average ${f2(mean(gaps))}, smallest ${f2(Math.min(...gaps))}, largest ${f2(Math.max(...gaps))}`);
	const windowGaps = main.months.map((m, i) => mainRates[i] - cash.get(m)!);
	line(`  the ${MAIN_YEARS}-year window, chosen series: average loan rate ${f2(mainStats.mean)}, average cash rate target ${f2(mean(main.months.map((m) => cash.get(m)!)))}, average gap ${f2(mean(windowGaps))}`);
	for (const run of [mainStats.run!.low, mainStats.run!.high]) {
		const ms = main.months.filter((m) => m >= run.from && m <= run.to);
		line(`  ${run.from} to ${run.to}: average loan rate ${f2(run.value)}, average cash rate target ${f2(mean(ms.map((m) => cash.get(m)!)))}`);
	}
	{
		const cashMonths = [...cash.keys()].sort();
		const lowest = Math.min(...cashMonths.map((m) => cash.get(m)!));
		const at = cashMonths.filter((m) => cash.get(m)! === lowest);
		const low = mainStats.run!.low;
		line(`  lowest monthly cash rate target in ${f11.file} (${cashMonths[0]} on): ${f2(lowest)}, in ${at.length} months, ${at[0]} to ${at[at.length - 1]}; ${at.filter((m) => m >= low.from && m <= low.to).length} of them inside the low run`);
	}

	// The neutral-rate estimates behind Graph 3 of the RBA speech of 26 March 2026, extracted
	// from the speech's own data file (docs/data-sources.md says how).
	const neutral = parseCsv(readFileSync(join(RAW, 'rba-speech-2026-03-26-graph3-nominal-neutral-rate.csv'), 'utf8'));
	const names = neutral[0].slice(1);
	const full = neutral.slice(1).filter((r) => r.length === names.length + 1 && r.slice(1).every((c) => c !== ''));
	const last = full[full.length - 1];
	const estimates = last.slice(1).map(Number);
	const spread = mean(recent);
	console.log(`\nRBA central estimates of the nominal neutral cash rate, dated ${last[0]} in the file (the latest date with all ${names.length}):`);
	names.forEach((n, i) => line(`  ${n.padEnd(22)} ${f2(estimates[i])}`));
	line(`  lowest ${f2(Math.min(...estimates))}, highest ${f2(Math.max(...estimates))}, average ${f2(mean(estimates))}`);
	line(`  plus the last-${SPREAD_MONTHS}-months gap (${f2(spread)}): lowest ${f2(Math.min(...estimates) + spread)}, highest ${f2(Math.max(...estimates) + spread)}, average ${f2(mean(estimates) + spread)}`);
	line(`  plus the ${MAIN_YEARS}-year average gap (${f2(mean(windowGaps))}): average ${f2(mean(estimates) + mean(windowGaps))}`);
	const lowB = Number(button(mainStats.run!.low.value));
	const baseB = Number(button(mainStats.mean));
	const highB = Number(button(mainStats.run!.high.value));
	line(`  cash rate implied by each button at the last-${SPREAD_MONTHS}-months gap: low ${f2(lowB - spread)}, baseline ${f2(baseB - spread)}, high ${f2(highB - spread)}`);
	for (const [name, b] of [['low', lowB], ['baseline', baseB], ['high', highB]] as const) {
		const implied = b - spread;
		line(`    ${name} ${f2(implied)}: below ${estimates.filter((e) => e > implied).length} of the ${estimates.length} estimates, above ${estimates.filter((e) => e < implied).length}`);
	}
	const middle = mean(estimates) + spread;
	line(`  each button less the average estimate plus the last-${SPREAD_MONTHS}-months gap (${f2(middle)}): low ${signed(lowB - middle)}, baseline ${signed(baseB - middle)}, high ${signed(highB - middle)}`);
	const top = Math.max(...estimates) + spread;
	const lifted = [mainStats.run!.low.value, mainStats.mean, mainStats.run!.high.value].map((x) => x + wageLift);
	line(`  the same for the figures lifted by ${f2(wageLift)} (section 9): low ${signed(lifted[0] - middle)}, baseline ${signed(lifted[1] - middle)}, high ${signed(lifted[2] - middle)}; the lifted high less the highest estimate plus the gap (${f2(top)}): ${signed(lifted[2] - top)}`);
}

heading('9. Wage growth and inflation over the same periods');
{
	// Year-ended growth at each quarter-end inside the period, averaged.
	const periods: [string, string, string, number][] = [
		[`the ${MAIN_YEARS}-year window`, main.months[0], latest, mainStats.mean],
		[`the low ${RUN_MONTHS / 12} years`, mainStats.run!.low.from, mainStats.run!.low.to, mainStats.run!.low.value],
		[`the high ${RUN_MONTHS / 12} years`, mainStats.run!.high.from, mainStats.run!.high.to, mainStats.run!.high.value]
	];
	for (const id of [WAGES, PRICES]) {
		const t = tableOf(id);
		const series = get(id);
		const quarters = [...series.keys()].sort();
		line(`${id}, ${t.titles.get(id)}, published ${t.published.get(id)}, source: ${t.sources.get(id)}`);
		line('  ' + 'period'.padEnd(22), 'from   ', 'to     ', 'quarters', 'growth', 'loan rate', 'loan rate less growth');
		for (const [label, from, to, rate] of periods) {
			const qs = quarters.filter((q) => q >= from && q <= to);
			const growth = mean(qs.map((q) => series.get(q)!));
			line('  ' + label.padEnd(22), from, to, String(qs.length).padStart(8), f2(growth).padStart(6), f2(rate).padStart(9), signed(rate - growth).padStart(8));
		}
		const lastQ = quarters[quarters.length - 1];
		line(`  latest quarter, ${lastQ}: ${series.get(lastQ)!.toFixed(1)}`);
	}

	const r = mainStats.run!;
	const b = [Number(button(r.low.value)), Number(button(mainStats.mean)), Number(button(r.high.value))];
	line(`Each button less ${ASIC_WAGE_GROWTH} wage growth: ${b.map((x) => (x - ASIC_WAGE_GROWTH).toFixed(1)).join(', ')}. Less ${ASIC_PRICE_INFLATION} inflation: ${b.map((x) => (x - ASIC_PRICE_INFLATION).toFixed(1)).join(', ')}.`);

	// The figures lifted for ASIC's wage growth (wageLift, above section 8). Printed, not applied.
	const lift = wageLift;
	const liftedB = [r.low.value, mainStats.mean, r.high.value].map((x) => Number(button(x + lift)));
	line(`As published: low ${button(r.low.value)}, baseline ${button(mainStats.mean)}, high ${button(r.high.value)} | ${f3(r.low.value)} ${f3(mainStats.mean)} ${f3(r.high.value)}`);
	line(`If each figure were lifted by ${f2(lift)} (${ASIC_WAGE_GROWTH} less ${f2(mean(wagesInWindow))}): low ${button(r.low.value + lift)}, baseline ${button(mainStats.mean + lift)}, high ${button(r.high.value + lift)} | ${f3(r.low.value + lift)} ${f3(mainStats.mean + lift)} ${f3(r.high.value + lift)}`);
	line(`Each lifted figure less ${ASIC_WAGE_GROWTH} wage growth: ${liftedB.map((x) => (x - ASIC_WAGE_GROWTH).toFixed(1)).join(', ')}.`);
}

// ---------------------------------------------------------------------------------------------
// The CSV the page's chart draws
// ---------------------------------------------------------------------------------------------

const csv = ['month,rate,series_id', ...main.months.map((m, i) => `${m},${main.picks[i].rate},${main.picks[i].id}`)].join('\n') + '\n';
writeFileSync(OUT_CSV, csv);
heading('10. Written');
console.log(`${OUT_CSV}: ${main.months.length} rows, ${main.months[0]} to ${latest}`);
