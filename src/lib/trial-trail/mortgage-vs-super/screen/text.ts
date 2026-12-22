import { monthsBetween } from '../../shared/calendar.js';
import type { FlagCode, PayFrequency, ProblemCode, TrailName, YearMonth } from '../types.js';
import { FACTS, type Facts, type RateTodayFacts, type SuperOffsetFacts } from './facts.js';
import type { FieldId, PresetName } from './fields.js';
import { dollars, dollarsAndCents, dollarsExact, financialYear, fixed, monthName, monthShortYear, monthYear, percent, percentPlain, percentTyped, wholeNumber } from './format.js';
import { PAGE_TEXT, superAccessWords, type Para } from './page-text.js';
import { point, points, type PointLetter } from './point.js';
import { theWorkedExample, WORKED_EXAMPLE, type ExampleInputs, type WorkedFigures } from './worked-example.js';

// The page's own words live in `page-text.ts`, so a page outside the tool can read them without
// the engine (step 5n, D1). They are `TEXT.page` here, the same object.
export { openingWords, trailWords, type Para } from './page-text.js';

/**
 * Every word a visitor reads on the Mortgage vs Super page: labels, hints, drawers, results,
 * the statements ASIC Instrument 2022/603 requires, and "How this calculator works".
 *
 * The owner approved each sentence in step 3a's plan, the charts' words in step 3b's, and the
 * words that are on paper only in step 3c's, on 2026-10-12. The page uses no other word:
 * no component holds one (`no-words-in-components.test.ts`).
 *
 * The page reports figures and describes them. It never says which trail to take, and no word of
 * advice is in this file (`no-barred-word.test.ts`). The one exception is `LAWFUL_STATEMENT`.
 *
 * A figure the law sets and a figure on a button is never typed into a sentence. Each comes from
 * `facts.ts`, which reads the dated rules file and `presets.ts`.
 */

export interface Limitation {
	id: string;
	title: string;
	text: string;
}

/**
 * The statement section 7(1)(f)(v) of the instrument requires, in the instrument's own words. It
 * is written once and shown twice: before the fields, and with the headline.
 */
export const LAWFUL_STATEMENT =
	'This calculator is not intended to be relied on for the purpose of making a decision in relation to a financial product. Users should consider obtaining advice from a financial services licensee before making any financial decisions.';

/**
 * Figures that were measured, quoted in the drawers. Not rules, and not on a button. The latest
 * loan rate and the cash rate moves since are one dated fact, `f.rateToday` (`rate-today.ts`).
 */
const HISTORY = {
	wageGrowth: '3.0%'
};

const TRAIL: Record<TrailName | 'cushion', string> = { super: 'Super trail', offset: 'Offset trail', cushion: 'Cushion trail' };
/** The trails a run has, as a sentence counts them: three with a cushion, two with none. */
const allTrails = (cushion: boolean): string => (cushion ? 'all three trails' : 'both trails');
const A_PAY: Record<PayFrequency, string> = { monthly: 'a month', fortnightly: 'a fortnight' };
const EACH_PAY: Record<PayFrequency, string> = { monthly: 'monthly', fortnightly: 'fortnightly' };
/** The four sentences on when super can be used (step 5u), typed once in `page-text.ts`. */
const access = (f: Facts) => superAccessWords(f).items;

/** An age in years and months: "55", "55 and 1 month", "55 and 11 months". */
function ageWords(years: number, months: number): string {
	if (months === 0) return `${years}`;
	return `${years} and ${months} ${months === 1 ? 'month' : 'months'}`;
}

/**
 * Why a pension paying off the super trail's loan starts in its month (step 17): the month you turn
 * 60, the month after point A, or, when the chart draws no A (it comes after B), the month after the
 * super from the extra amount reaches what the super trail still owes.
 */
export type PayingOffFrom = 'sixty' | 'afterA' | 'afterUndrawnA';
/** The same for the cushion trail, whose start follows its goal month, D, when that comes after 60. */
export type CushionPayingOffFrom = 'sixty' | 'afterD' | 'afterUndrawnD';

/**
 * "From 65, super can be taken in any amount, whether you work or not" without its full stop, so a
 * sentence can go on from it: quoted from "When super can be used", where it is typed once
 * (`super-access-typed-once.test.ts`).
 */
const fromSixtyFive = (f: Facts) => access(f)[3].replace(/\.$/, '');

function startWords(from: PayingOffFrom, f: Facts): string {
	if (from === 'sixty') return `the month you turn ${f.preservationAge}`;
	if (from === 'afterA') return `the month after ${point('A')}`;
	return 'the month after the super from the extra amount reaches what the super trail still owes';
}

function cushionStartWords(from: CushionPayingOffFrom, f: Facts): string {
	if (from === 'sixty') return startWords('sixty', f);
	if (from === 'afterD') return `the month after ${point('D')}`;
	return 'the month after the two together reach what the cushion trail still owes';
}

/** An amount above nil, to the dollar: one that rounds to $0 reads "less than $1", so no payment reads as $0. */
const paidAmount = (amount: number): string => (Math.round(amount) === 0 ? 'less than $1' : dollars(amount));

/**
 * How the normal repayments end the cushion trail's loan: at what the offset holds, with the cushion for
 * the rest, or, when the last one leaves nothing for the cushion to pay (`null`), at nil.
 */
const repaymentsEnd = (date: YearMonth, age: AgeAt, fromCushion: number | null): string =>
	fromCushion === null
		? `pay off the rest in ${monthYear(date)}, at ${ageWords(age.years, age.months)}.`
		: `bring what is owed down to what the offset holds in ${monthYear(date)}, at ${ageWords(age.years, age.months)}. ${cushionPays(fromCushion)}`;
const cushionPays = (amount: number): string => `The loan could then be paid off with ${paidAmount(amount)} from the cushion.`;

/**
 * The visitor's super return inside a sentence, as they typed it: 5.25%, and under zero "a loss of
 * 1.5%" (the owner, 2026-10-12). A list of rates keeps the minus sign.
 */
function returnWords(rate: number): string {
	return rate < 0 ? `a loss of ${percentTyped(-rate)}` : percentTyped(rate);
}

/**
 * The loan rate drawer's "Today's rate" (the plan, F61 item 19, approved by the owner on
 * 2026-11-05). Every date and figure is the dated fact's. The words fit its shape: two rises of the
 * same size since the month. `rate-today-is-read-from-the-fact.test.ts` pins that shape, so a new
 * move fails a test and goes back to the owner rather than being papered over.
 */
function todaysRate(t: RateTodayFacts): string {
	const [first, second] = t.moveDays;
	return `The average rate borrowers paid in ${t.month} was ${t.rate}. That was the latest month the RBA had published when these figures were checked on ${t.checked}${t.sameAsHigh ? ', and it is the same figure as the high' : ''}. Since then the RBA has raised its cash rate target twice, by ${t.moveSize} percentage points on ${first} and again on ${second}, to ${t.target}. If lenders pass both rises on in full, variable rates go up by about ${t.movesTotal} percentage points${t.movesTakeItAboveHigh ? ', above the high' : ''}. A later month can be higher or lower, and you can type your own loan's rate.`;
}

/** The sentence "Why the baseline is offered" gains after its August sentences (F61 item 19). It ends with a space. */
function sinceThen(t: RateTodayFacts): string {
	return t.moveCount === 0 ? '' : 'The RBA has raised the cash rate twice since then. ';
}

export interface FieldWords {
	label: string;
	/** The field's name in the "still to set" list. */
	short: string;
	hint: string;
	/**
	 * `x` is the worked example's figures, for a drawer that quotes them. Left out, the example for
	 * the rules the page runs on is used.
	 */
	drawer: (f: Facts, x?: WorkedFigures) => Para[];
	/** The source line at the foot of an assumption's drawer. */
	source?: (f: Facts) => string;
	/** How each button's figure was worked out. */
	buttons?: Partial<Record<PresetName, (f: Facts) => string>>;
}

/**
 * What reaches each trail from the worked example's extra amount. Approved by the owner on
 * 2026-11-02 (the plan, F61 item 2); both of the extra amount's drawers carry it.
 */
function intoEachTrail(f: Facts, x: WorkedFigures): string {
	return `Into super, ${f.contributionsTax} contributions tax comes off, so ${dollars(x.firstYear.intoSuper)} goes in. Taken as pay, income tax and the Medicare levy come off first: on a salary of ${dollars(x.salary.used)}, ${dollars(x.firstYear.intoOffset)} goes into the offset. The calculator follows both, month by month, until the money in the offset reaches what the offset trail still owes.`;
}

/**
 * The cap paragraph in both of the extra amount's drawers (the plan, F61 item 3, approved on
 * 2026-11-02; its last two sentences as the owner approved them on 2026-11-04, F62 item 2).
 */
function capParagraph(f: Facts): string {
	return `There is a yearly cap on before-tax contributions to super: ${f.cap} in ${f.rulesYear}. Your employer's ${f.superGuarantee} and any salary sacrifice already in place count toward it. So do contributions from another employer, and personal contributions you claim as a tax deduction. The calculator does not know of those: if you have any, the room is smaller than it shows. To see what has gone in so far this year, look at your super fund's app, website or statement, or at the ATO's online services in myGov (select Super, Information, then Concessional contributions). The ATO's figures come from what your funds report, so they may not be up to date. The extra amount cannot be more than the room left. Where it is, the calculator uses the room, in every trail, so they stay comparable.`;
}

/**
 * The extra amount's main form: what the visitor could spare from each pay (the plan, F61 item
 * 14). The hint and the drawer's first paragraph are the owner's words; the rest was approved in
 * step 5b's plan on 2026-11-04. Every figure is the worked example's, read from the engine.
 */
const SPARE_WORDS: FieldWords = {
	label: 'Extra you could spare, each pay (after tax)',
	short: 'the extra you could spare',
	hint: 'The part of each pay, after tax, you could do without, for super or your mortgage offset.',
	drawer: (f, x = theWorkedExample()) => {
		const each = EACH_PAY[x.spare.frequency];
		const between = Math.abs(x.spare.byWithholding - x.spare.atYearEnd);
		return [
			{
				text: `This is the money the calculator follows: the part of each pay you could do without. Say you could spare ${dollarsAndCents(x.spare.perPay)} from each ${each} pay, on a salary of ${dollars(x.salary.used)}.`
			},
			{
				text: `Salary sacrificed into super, ${dollars(x.inputs.extraPerYear)} a year before tax takes ${dollarsAndCents(x.spare.perPay)} out of each ${each} pay, because less tax is withheld from what is left. So ${dollarsAndCents(x.spare.perPay)} ${A_PAY[x.spare.frequency]} stands for ${dollars(x.inputs.extraPerYear)} a year before tax, and the calculator follows that amount down each trail.`
			},
			{ text: intoEachTrail(f, x) },
			{
				text: `Over a year every trail takes the same amount out of your pay. Tax withheld from each pay is not quite the tax worked out at year end. Here the super trail takes ${dollars(x.spare.byWithholding)} a year out of pay and the offset trail puts ${dollars(x.spare.atYearEnd)} into the offset, ${dollarsAndCents(x.spare.atYearEnd / 12)} a month. The ${dollars(between)} between them is settled in the tax return.`
			},
			{
				text: 'Because tax is withheld in whole dollars, more than one before-tax amount can take the same amount out of each pay. The calculator then uses the lowest, and the line under this field says so.'
			},
			{ text: capParagraph(f) },
			{ text: 'The amount grows each year with your salary, so it stays the same share of your pay.' },
			{ text: "If you would rather enter a before-tax amount a year, choose 'enter a before-tax amount a year instead' in this field's hint." }
		];
	}
};

const FIELD_WORDS: Record<FieldId, FieldWords> = {
	/** Step 5k (the owner, 2026-11-10): the month and year of birth, in place of the age in whole years. */
	birthMonth: {
		label: 'Month and year of birth',
		short: 'your month and year of birth',
		hint: `The day is not needed. For anyone aged ${FACTS.youngestAge} to ${FACTS.lastAgeBefore} today.`,
		drawer: (f) => [
			{
				text: `From it the calculator works out your age in every month of the run, so the chart is drawn against your age, with the years from ${f.preservationAge} to ${f.unrestrictedAge} shaded. A birthday counts from the first of its month, so the day you were born is not needed. So the calculator treats super as usable from the first of the month you turn ${f.preservationAge}, up to 30 days before the birthday itself.`
			},
			{
				text: `It is for people younger than ${f.preservationAge}, the age from which super can generally first be reached by someone still working. At ${f.preservationAge} or over the choice is a different one, so the calculator takes anyone aged ${f.youngestAge} to ${f.lastAgeBefore} today.`
			}
		]
	},
	takeHome: {
		label: 'Take-home pay, each pay',
		short: 'your take-home pay',
		hint: 'What lands in your account each pay, after tax.',
		drawer: (f) => [
			{
				text: 'The amount that reaches your bank account each pay, after tax, with any salary sacrifice you already have in place. Your payslip calls it net pay.'
			},
			{
				text: `The calculator works back from it to your salary before tax, using the ATO's withholding formulas for ${f.rulesYear} for one job with the tax-free threshold claimed. It shows the salary it found, and you can replace it with your own.`
			},
			{
				text: "The working back assumes nothing else is taken from your pay. The salary it finds will not match yours if your pay also has a study loan (HELP) repayment, extra tax withheld at your request, or deductions such as union fees or a novated lease, or if you have a second job. In those cases, choose 'enter your salary before tax instead' in this field's hint, and type your salary from your contract or payslip. If you keep the salary worked back, the calculator still runs, but its tax and super figures are for that salary, not yours."
			}
		]
	},
	existingSacrificePerYear: {
		label: 'Salary sacrifice already in place, a year',
		short: 'salary sacrifice already in place (it can be $0)',
		hint: 'Before tax, a year. Set it even when it is $0.',
		drawer: (f) => [
			{
				text: 'What you already put into super from your pay before tax, a year, on top of what your employer has to pay. If you have none, set $0: the calculator will not assume it for you.'
			},
			{
				text: `It counts toward the yearly cap on these contributions, together with your employer's ${f.superGuarantee}, so it sets how much room is left for the extra amount. It is in every trail and grows with your salary.`
			},
			{
				text: `Your payslip, or your employer's payroll or HR portal, shows it as salary sacrifice or as a before-tax super contribution. Multiply a monthly amount by ${f.paysMonthly}, or a fortnightly amount by ${f.paysFortnightly}.`
			}
		]
	},
	loanBalance: {
		label: 'Still owing on the home loan',
		short: 'what is still owing on the loan',
		hint: 'What you owe today, less anything already in your offset.',
		drawer: () => [
			{ text: 'One number: what you still owe on your home loan today. Not the value of the home, and not the amount first borrowed.' },
			{
				text: 'If you already have money in an offset account, take it off first. A loan of $500,000 with $40,000 in the offset is entered as $460,000, because that is what interest is charged on. The calculator has no separate field for an offset balance you already have.'
			},
			{
				text: "It treats the loan as one loan at one variable rate, with the minimum repayment worked out from the years left. Your lender's app or latest statement shows the balance."
			}
		]
	},
	loanYearsLeft: {
		label: 'Years left on the loan',
		short: 'the years left on the loan',
		hint: 'How many years until the loan is due to be paid off.',
		drawer: () => [
			{ text: 'The years left until the loan is due to be paid off on its current schedule. A 30-year loan taken out 5 years ago has 25 years left.' },
			{
				text: 'With the amount owing and the loan rate, it sets the minimum monthly repayment. The repayment is the same in every trail and stays the same for the whole run. If you pay more than the minimum now, the calculator does not know: it uses the minimum.'
			},
			{ text: "Your loan statement or lender's app shows the remaining term." }
		]
	},
	/**
	 * The extra amount's year form: a before-tax amount a year. Its label, hint and short name were
	 * approved by the owner on 2026-11-02 (the plan, F61 item 2); its drawer was rewritten in step
	 * 5b's plan, approved on 2026-11-04. The main form, what the visitor could spare from each pay,
	 * is `TEXT.extraForm.spare`.
	 */
	extraPerYear: {
		label: 'Extra you could put aside, a year (before tax)',
		short: 'the extra you could put aside',
		hint: `Part of your salary that could go into super or into your mortgage offset. For example, ${dollars(WORKED_EXAMPLE.extraPerYear)} a year.`,
		drawer: (f, x = theWorkedExample()) => [
			{
				text: `This is the money the calculator follows, as a before-tax amount a year: part of your salary that could be salary sacrificed into super, or taken as pay and put in your mortgage offset. Say it is ${dollars(x.inputs.extraPerYear)} a year.`
			},
			{ text: intoEachTrail(f, x) },
			{
				text: `Salary sacrificed, ${dollars(x.inputs.extraPerYear)} a year takes ${dollarsAndCents(x.spare.perPay)} out of each ${EACH_PAY[x.spare.frequency]} pay, because less tax is withheld from what is left. Over a year every trail takes the same amount out of your pay.`
			},
			{ text: capParagraph(f) },
			{ text: 'The amount grows each year with your salary, so it stays the same share of your pay.' },
			{
				text: "If you know what you could spare from each pay rather than a before-tax amount, choose 'enter what you could spare from each pay instead' in this field's hint."
			}
		]
	},
	/**
	 * The offset cushion, which adds the third trail. Optional, with no figure suggested. It counts new
	 * money only, because the loan is entered less anything already in the offset; and it is the
	 * balance in the account, where the chart is in today's dollars.
	 */
	cushion: {
		label: 'Offset cushion (optional)',
		short: 'the offset cushion',
		hint: 'Adds a third trail: the extra amount goes into your offset until it holds this much, then into super. Count new money only, as the loan is already entered less anything in your offset.',
		drawer: () => [
			{
				text: 'An amount you may want to hold in your offset. With a figure here, the calculator follows a third trail, the cushion trail, and the chart shows it from the month the cushion is full. If the offset could pay off the loan before then, a line under the chart says so. The extra amount is taken as pay and put in the offset, as in the offset trail, until the new money there reaches this amount. From then on the extra amount is salary sacrificed into super, as in the super trail. The cushion stays in the offset and goes on cutting the interest charged.'
			},
			{
				text: `It counts new money only. The loan is already entered less anything in your offset, so money already there is not part of it. With ${dollars(40_000)} there now, someone who wants ${dollars(100_000)} in the account enters ${dollars(100_000 - 40_000)}.`
			},
			{
				text: "It is the balance in the account, in the dollars of the month it is reached. The chart is in today's dollars, so the point where the cushion is full usually sits lower on the chart than the amount you enter."
			},
			{ text: 'Left blank, or at $0, the chart shows the super trail and the offset trail only.' }
		]
	},
	loanRate: {
		label: 'Loan rate',
		short: 'the loan rate',
		hint: "Your loan's variable interest rate, a year. Or use a figure from 20 years of rates.",
		drawer: (f) => [
			{
				text: "The interest rate on your loan, a year. The calculator holds it the same for the whole run, so it is a rate for many years, not only for today. You can type your own loan's rate, or use one of the three figures below."
			},
			{
				lead: 'Where the three figures come from.',
				text: "The Reserve Bank of Australia (RBA) publishes the average interest rate that owner-occupiers with variable loans actually pay. We took that rate for each of the 240 months from September 2006 to August 2026. For the years before the RBA measured it, we used the RBA's published rate for discounted variable loans. The baseline is the average of all 240 months. The low is the cheapest ten years in a row inside those 20 years, and the high is the dearest ten years in a row."
			},
			{
				lead: 'What they are, and are not.',
				text: `They are scenarios, not a forecast and not chances. Each is an average over ten or twenty years. It is not the range a single year falls in: the rate was at or below ${f.loanLow} in 59 of the 240 months, and at or above ${f.loanHigh} in 81 of them. The two ten-year stretches overlap by 43 months.`
			},
			{
				lead: "Today's rate.",
				text: todaysRate(f.rateToday)
			},
			{
				lead: 'Why the baseline is offered.',
				text: `A 20-year average is a past figure. Beside it: in August 2026, with its cash rate target at 4.35%, the RBA wrote that the cash rate was at the top of the range of its model estimates of the neutral rate, the rate that neither speeds up nor slows the economy. Borrowers were paying ${f.rateToday.rate} that month. ${sinceThen(f.rateToday)}So the high is about where loan rates stand when the cash rate is at the top of those estimates, and the baseline of ${f.loanBaseline} sits below that, at a cash rate of about 3.5%. That comparison is ours, not an RBA forecast.`
			},
			{
				lead: 'Wages.',
				text: `In the same 20 years wages grew about ${HISTORY.wageGrowth} a year. This calculator's wage-growth baseline is ${f.wage}. A loan rate from those years is therefore lighter against pay here than it was then. The figures were not adjusted for this. You can change the wage-growth figure.`
			}
		],
		source: () => 'Source: Reserve Bank of Australia 2026, tables F5, F6 and F1.1. The averages are our own working from those tables. The RBA does not endorse this calculator.',
		buttons: {
			low: () =>
				"The cheapest ten years in a row: February 2013 to January 2023. They take in the lowest cash rate since at least 1990: the RBA's target averaged 1.5% across those ten years, and was 0.10% from late 2020 to early 2022.",
			baseline: () => 'The average of all 240 months, September 2006 to August 2026.',
			high: (f) =>
				`The dearest ten years in a row: September 2006 to August 2016.${f.rateToday.sameAsHigh ? ` It is also the average rate borrowers paid in ${f.rateToday.month}.` : ''}`
		}
	},
	superReturn: {
		label: 'Super return',
		short: 'the super return',
		hint: 'A year, after investment fees and tax. Held the same for every year.',
		drawer: (f) => [
			{
				text: 'The return your super earns a year. The calculator uses one figure for every year of the run. Real returns move a great deal from year to year, and the calculator shows none of that: no year falls, and no year jumps.'
			},
			{
				lead: 'Which fees are in.',
				text: "The three figures below are after investment fees and after tax on the fund's earnings. They are before each fund's administration fee (two of the six funds took part of that fee out of their published return for some of the years). If you type your own figure and want the administration fee counted, take it off first. Your own fund's return for your own investment option may be higher or lower than any of these."
			},
			{
				lead: 'Where the three figures come from.',
				text: 'We took the yearly returns that six large super funds published for their default investment option, the one most of their members are in, for the 20 financial years from July 2005 to June 2025, and averaged the six for each year. For one of the six, whose default option does not go back 20 years, the matching option with the same investments was used. The baseline is the one steady yearly rate that would have turned a dollar into the same amount over those 20 years. The low is the same sum for the weakest ten years in a row, and the high for the strongest ten years in a row. The six are the funds for which a 20-year record was found. A set chosen that way may read higher than super as a whole.'
			},
			{
				lead: 'What they are, and are not.',
				text: `They are scenarios, not a forecast and not chances. Each is an average over ten or twenty years, not the range a single year falls in. In those 20 years the yearly return was at or above ${f.superHigh} in 10 years, at or below ${f.superLow} in 6, and between the two in only 4. Four of the 20 years were losses: the weakest was a loss of about 11%, and the strongest year was a gain of about 19%. The low and the high share eight of their ten years: the low has the losses of 2008 and 2009 in it and the high does not. Even the low is a ten-year stretch in which super grew faster than wages. No button shows a long poor run.`
			},
			{
				lead: 'The past 20 years against what is expected.',
				text: `The baseline of ${f.superBaseline} is what the past 20 years gave. Figures that look forward are lower. ASIC's Moneysmart superannuation calculator assumes 6.1% a year for a balanced option and 6.8% for a high growth option (its outlook is dated June 2026). Four large funds' own long-term targets for their default option come to 5.6% to 6.5% a year when inflation is ${f.price}. Those forward-looking figures put the super return and the loan rate much closer together than the past 20 years did: about half a percentage point apart, against ${f.baselineGap} points between the two baselines here. The low, ${f.superLow}, sits inside the forward-looking range. The baseline and the high sit above it.`
			},
			{
				lead: 'Wages.',
				text: `In the same 20 years wages grew about ${HISTORY.wageGrowth} a year. This calculator's wage-growth baseline is ${f.wage}. A return from those years is therefore lower against pay here than it was then. The figures were not adjusted for this. You can change the wage-growth figure.`
			}
		],
		source: () =>
			'Source: the yearly returns six large super funds published for their default investment options (for one fund, the matching option with the same investments), collected in June 2026. The averages are our own working. No fund is named, because this calculator promotes no product.',
		buttons: {
			low: () => 'The weakest ten financial years in a row: July 2007 to June 2017, which begin with the losses of the global financial crisis.',
			baseline: () => 'The one steady yearly rate that matches all 20 financial years, July 2005 to June 2025.',
			high: () => 'The strongest ten financial years in a row: July 2009 to June 2019.'
		}
	},
	wageGrowth: {
		label: 'Wage growth',
		short: 'wage growth',
		// Step 21 of the simple version (NEW, approved by the owner 2026-11-28): "not this calculator's estimate", was "not YEETF's estimate".
		hint: `How fast pay rises each year. ${FACTS.wage} is ASIC's standard figure, not this calculator's estimate. You can set your own.`,
		drawer: (f) => [
			{ text: 'How fast wages rise each year. It does three jobs here.' },
			{ text: 'Your salary grows by it each 1 July, and the extra amount and any salary sacrifice already in place grow with it.' },
			{ text: `The yearly cap on before-tax super contributions grows by it, in steps of ${f.capStep}.` },
			{
				// NEW (step 4): the retirement age in place of the target age.
				text: `Every dollar figure up to the retirement age, ${f.assumedRetirementAge} if that field is left blank, is brought back to today's dollars by it. That is what makes a figure 15 years away comparable with your pay today.`
			},
			{
				// Step 21 (NEW, approved by the owner 2026-11-28): "not this calculator's estimate", was "not YEETF's estimate".
				text: `The baseline, ${f.wage} a year, is not this calculator's estimate. It is the rate ASIC sets for calculators like this one, and it reflects the long-term forecast of wage growth in the Australian Government's 2023 Intergenerational Report. Over the 20 years to 2026 wages grew about ${HISTORY.wageGrowth} a year.`
			},
			{ text: "A higher figure makes every future dollar smaller in today's dollars, in every trail." }
		],
		buttons: {
			baseline: () =>
				"ASIC's default rate for wage inflation, in ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603, for use from 1 January 2025."
		}
	},
	priceGrowth: {
		label: 'Price growth',
		short: 'price growth',
		// NEW (step 4): the retirement age in place of the target age.
		hint: `Only for amounts dated after the retirement age, ${FACTS.assumedRetirementAge} if that field is left blank. ASIC's standard figure is ${FACTS.price}.`,
		drawer: (f) => [
			{
				text: `How fast prices rise each year. It is used for one thing only: bringing back to today's dollars any amount dated after the retirement age, ${f.assumedRetirementAge} if that field is left blank. For the years up to that age the wage-growth figure is used, and for the years after it, this one.`
			},
			{
				text: `The baseline, ${f.price} a year, is ASIC's default rate for price inflation. It is the middle of the Reserve Bank's 2% to 3% target for inflation.`
			}
		],
		buttons: {
			baseline: () => "ASIC's default rate for price inflation, in the same instrument."
		}
	},
	/**
	 * The retirement age, in place of the target age (step 4 of the simple version, the owner,
	 * 2026-11-19): optional, and blank is 67. ASIC Instrument 2022/603, s 7(1)(d) Note 1: a
	 * calculator that applies a retirement age lets the user change it. Every word NEW, a draft.
	 */
	retirementAge: {
		label: 'Retirement age (optional)',
		short: 'the retirement age',
		hint: `Used only to bring amounts back to today's dollars. Leave it blank to use ${FACTS.assumedRetirementAge}, the age ASIC's rules use when none is given.`,
		drawer: (f) => [
			{
				text: "Amounts on this page are in today's dollars. Up to this age they are brought back at the wage-growth figure, and after it at the price-growth figure, as ASIC's rules for calculators like this one set out."
			},
			{
				text: `Left blank, the calculator uses ${f.assumedRetirementAge}, the age ASIC's rules use when no retirement age is given. It is the age from which a person can become eligible for the Age Pension.`
			},
			{
				text: `It cannot be under ${f.preservationAge}. It moves no date on the chart and no amount dated before it: only the heights of amounts dated after it.`
			}
		]
	}
};

/** A sentence for each input the engine can find out of range, named as the engine names it. */
const OUT_OF_RANGE: Record<string, (f: Facts) => string> = {
	pay: () => 'Take-home pay has to be more than $0, with monthly or fortnightly chosen.',
	salaryBeforeTax: () => 'The salary you entered has to be more than $0.',
	existingSacrificePerYear: () => 'Salary sacrifice already in place cannot be less than $0, and has to be less than your salary.',
	loanBalance: () => 'The amount still owing has to be more than $0.',
	loanYearsLeft: (f) => `The years left on the loan have to be more than 0 and no more than ${f.longestLoanYears}.`,
	extraPerYear: () => 'The extra amount cannot be less than $0. Together with any salary sacrifice already in place, it has to be less than your salary.',
	cushion: () => 'The offset cushion cannot be less than $0.',
	loanRate: (f) => `The loan rate has to be from 0% to ${f.highestRate}.`,
	superReturn: (f) => `The super return has to be above a loss of ${f.lowestSuperReturn} and no more than ${f.highestRate}.`,
	wageGrowth: (f) => `Wage growth has to be above a fall of ${f.lowestGrowth} and no more than ${f.highestRate}.`,
	priceGrowth: (f) => `Price growth has to be above a fall of ${f.lowestGrowth} and no more than ${f.highestRate}.`,
	today: () => 'The month the run starts in is not a month the calculator can read. Reload the page.',
	// NEW (step 4).
	retirementAge: (f) => `The retirement age has to be from ${f.preservationAge} to ${f.oldestRetirementAge}.`
};

const PROBLEMS = {
	INPUT_MISSING: (short: string) => `Not set yet: ${short}.`,
	INPUT_OUT_OF_RANGE: OUT_OF_RANGE,
	SALARY_NOT_FOUND: (takeHome: number, frequency: PayFrequency, f: Facts) =>
		`No salary gives a take-home pay of ${dollarsAndCents(takeHome)} ${A_PAY[frequency]} under the ATO's withholding formulas for ${f.rulesYear}. Check the figure and how often you are paid, or enter your salary before tax yourself.`,
	// Step 11 (the owner, 2026-11-23, NEW, approved): "a month before that".
	START_BEFORE_RULES: (f: Facts) => `This calculator's rules start on ${f.rulesStart}. It cannot run from a month before that.`
} satisfies Record<ProblemCode, unknown>;

const FLAGS = {
	SALARY_BAND: (lowest: number, highest: number) =>
		`More than one salary gives this take-home pay, from ${dollars(lowest)} to ${dollars(highest)} a year, because tax is withheld in whole dollars. The calculator used the lowest. If you know your salary, enter it.`,
	CAP_REACHED: (year: number, tested: number, asked: number, cushion: boolean) =>
		`From ${financialYear(year)}, the extra amount is more than the room left under the cap on before-tax super contributions. In those years the calculator uses the room, in ${allTrails(cushion)}. In ${financialYear(year)} that is ${dollars(tested)} of the ${dollars(asked)} asked for.`,
	NO_CAP_ROOM: (year: number, cap: number) =>
		`There is no room under the cap in ${financialYear(year)}: your employer's contributions and the salary sacrifice already in place use all ${dollars(cap)} of it. No extra amount goes in, in a year with no room.`,
	EXISTING_OVER_CAP: (year: number, cap: number) =>
		`From ${financialYear(year)}, your employer's contributions and the salary sacrifice already in place come to more than the cap of ${dollars(cap)}. The calculator does not work out the extra tax on contributions over the cap.`,
	EMPLOYER_CEILING: (year: number, ceiling: number, f: Facts) =>
		`From ${financialYear(year)}, your salary is above ${dollars(ceiling)}, the pay above which an employer does not have to pay the ${f.superGuarantee}. The calculator counts employer contributions on pay up to that figure only. Some employers pay on the whole salary.`,
	DIVISION_293: (year: number, f: Facts, cushion: boolean) =>
		`From ${financialYear(year)}, your income plus your before-tax super contributions pass ${f.division293}. Above that a further ${f.contributionsTax} tax applies to some or all of those contributions (Division 293). The calculator does not work it out, so from that year the super trail's figure is higher than it would be after that tax${cushion ? ", and so is the cushion trail's once its extra amount goes into super" : ''}.`,
	/**
	 * Approved by the owner in step 2c's plan (2026-10-13). `now` is the offset's figures for the
	 * flag's year. `other` is the run's other figures, when the run crosses a change in them: from a
	 * later year, or before the flag's figures started.
	 */
	LOW_INCOME_SUPER_OFFSET_NOT_COUNTED: (year: number, notCounted: number, now: SuperOffsetFacts, other: { when: 'from' | 'before'; year: number; figures: SuperOffsetFacts } | null, cushion: boolean) => {
		// With a cushion: whose the amount is, and that the cushion trail, which puts less into super, can have another.
		const [adds, lower] = cushion
			? [
					` in a trail that puts it into super: ${dollarsExact(notCounted)} for ${financialYear(year)} in the super trail. The cushion trail puts the extra amount into super only once its cushion is full, so its amount for a year can be the same, smaller or nothing`,
					"the super trail's figure is lower than it would be with it, and so is the cushion trail's from the first year it would have had an amount"
				]
			: [`, in the super trail only: ${dollarsExact(notCounted)} for ${financialYear(year)}`, "the super trail's figure is lower than it would be with it"];
		const base = `From ${financialYear(year)}, the low income super tax offset is not counted. After a year ends, the government pays into super ${now.rate} of that year's before-tax contributions, up to ${now.maximum}, for a person whose income is ${now.incomeLimit} or less. The contributions that are in ${allTrails(cushion)} already bring in part of it. The extra amount would bring in more${adds}. The calculator leaves that payment out, so from that year ${lower}. The calculator goes by your salary alone: other income, deductions and the offset's other conditions are not checked.`;
		if (other === null) return base;
		return `${base} ${other.when === 'from' ? 'From' : 'Before'} ${financialYear(other.year)} the limits are ${other.figures.incomeLimit} and ${other.figures.maximum}.`;
	},
	LOW_INCOME_LEVY_NOT_MODELLED: (year: number, f: Facts, cushion: boolean) =>
		`In ${financialYear(year)} your pay after salary sacrifice is under ${f.levyFullFrom}, where the Medicare levy is reduced for low incomes. The calculator charges the full ${f.levy} on every income, so ${cushion ? 'what the offset trail and the cushion trail put in the offset, and the change in pay,' : "the offset trail's deposit and the change in pay"} can be out by a small amount, in either direction.`,
	RULES_OUT_OF_DATE: (f: Facts) =>
		`This run starts after ${f.rulesEnd}. The tax rates, the cap and the other rules used are those for ${f.rulesYear}, last checked on ${f.rulesChecked}. They may have changed.`
} satisfies Record<FlagCode, unknown>;

function limitations(f: Facts): { heading: string; items: Limitation[] }[] {
	return [
		{
			heading: 'About super',
			items: [
				{
					id: 'noAccess',
					title: `No access before ${f.preservationAge}.`,
					// Step 21 of the simple version (NEW, approved by the owner 2026-11-28), was "... only under the
					// rules above.": since step 20 "When super can be used" is not on screen with the results.
					text: `Money in super generally cannot be taken out before ${f.preservationAge}, and from ${f.preservationAge} only under conditions the law sets, such as retiring or turning ${f.unrestrictedAge}. Money in an offset can be taken out at any time. The figures put no dollar value on that difference.`
				},
				{
					id: 'noMarketFall',
					title: 'No market fall is shown.',
					// NEW (step 4): "in the years before super is used on the loan", was "shortly before your target age".
					text: 'The super return is the same every year. Real returns rise and fall, and a fall in the years before super is used on the loan would leave a trail with money in super lower than shown. The button figures are averages over ten and twenty years, and none of them shows a poor decade.'
				},
				{
					// Step 17 (F97 item 3, NEW, approved by the owner 2026-11-26): the effect of the TTR payments
					// being worked on the super from the extra amount alone (7(1)(f)(ii)).
					id: 'pensionPart',
					title: 'Only the super from the extra amount is counted.',
					text: `The TTR payments are worked out on the super the extra amount built, because the calculator does not ask for the rest of your super. A real TTR pension can hold all of it, so each ${f.ttrMaximum} would be larger, and fewer payments could pay off the loan.`
				},
				{
					id: 'fees',
					title: 'Fees outside the return.',
					text: "Only what is inside your super return figure is counted. A fund's administration fee is not taken off unless you lowered the return to allow for it. A trail with money in super is then higher than it would be after that fee."
				},
				{
					id: 'division293',
					title: 'Division 293.',
					text: `Where income plus before-tax contributions pass ${f.division293}, a further ${f.contributionsTax} tax applies to those contributions. It is flagged and not worked out, so above that level a trail that puts the extra amount into super is shown higher than it would be.`
				},
				{
					id: 'lowIncomeSuperOffset',
					title: 'The low income super tax offset',
					text: `is not counted. On a low income the government pays back some or all of the ${f.contributionsTax} contributions tax, so at those incomes a trail that puts the extra amount into super can be shown lower than it would be. It is flagged from the first year the extra amount would have added to it in the super trail.`
				},
				{
					id: 'carryForward',
					// Step 11 (the owner, 2026-11-23, NEW, approved): "previous", the ATO's word.
					title: 'Unused cap from previous years.',
					text: 'In some cases unused cap amounts from previous years raise your cap. They are not counted, so the room shown may be smaller than the room you have.'
				},
				{
					id: 'capLater',
					title: 'The cap in later years is an assumption.',
					text: `The cap is ${f.cap} for ${f.rulesYear}. For later years the law indexes it to average earnings that are not known yet. The calculator grows it by your wage-growth figure, in steps of ${f.capStep}, starting from ${f.cap}. It can reach the next step up to two years later than the law's own sum would, and in those years the room may be smaller than it turns out to be.`
				},
				{
					id: 'employer',
					title: 'Employer contributions.',
					text: `Your employer's ${f.superGuarantee} is counted on salary up to ${f.employerCeiling}, a ceiling that moves with the cap. An employer who pays on a higher salary, or pays more than ${f.superGuarantee}, leaves less room than shown. Contributions from another employer, and personal contributions claimed as a tax deduction, are not counted either, and they too leave less room than shown.`
				}
			]
		},
		{
			heading: 'About tax',
			items: [
				{
					id: 'lawUnchanged',
					title: 'Tax rules stay as legislated.',
					text: `Tax rates are those in the law on ${f.rulesChecked}, including the fall in the lowest rate from ${f.lowestRateNow} to ${f.lowestRateNext} on ${f.lowestRateNextFrom}. A later change in the law changes the result.`
				},
				{
					id: 'thresholds',
					title: 'Tax thresholds do not rise.',
					text: `The law has no rule for indexing them, so they stay at today's dollar amounts while your salary grows. Over a long run a growing salary crosses into a higher rate, and from then on a dollar put in the offset bears more tax. A salary of ${f.thresholdSalary} growing ${f.wage} a year passes ${f.thirdThreshold} after about ${f.thresholdYears} years.`
				},
				{
					id: 'levy',
					title: "The Medicare levy's low-income reduction",
					text: 'is not counted. It is flagged when it would apply.'
				},
				{
					id: 'help',
					title: 'Study loans and other amounts taken from pay',
					text: "are not counted. With any of them the salary worked back from take-home pay is out, and so is the before-tax amount worked back from what you could spare. Choose 'enter your salary before tax instead' in the take-home pay field and type your own salary, and 'enter a before-tax amount a year instead' in the extra amount's field."
				}
			]
		},
		{
			heading: 'About the loan',
			items: [
				{
					id: 'oneRate',
					title: 'One rate for the whole run.',
					text: "A real variable rate moves. A higher rate later lifts the figure of a trail with money in the offset, and a lower one cuts it."
				},
				{
					id: 'redraw',
					title: 'An offset, not redraw.',
					text: 'The money is treated as sitting in an offset account that comes dollar for dollar off the balance interest is charged on. Redraw, or an offset that counts only in part, works differently.'
				},
				{
					id: 'minimumRepayment',
					title: 'The minimum repayment only.',
					text: 'The repayment is worked out once and never changes. Extra repayments you already make are not counted.'
				},
				{
					id: 'extraStops',
					title: 'After the extra amount stops.',
					// NEW (step 4, a draft for the owner): B and C in place of the comparison and the target age.
					// Step 6 of the simple version: each mark named "point ● B" (`point.ts`).
					text: `From the month after ${point('B')}, when the money in the offset reaches what the offset trail still owes or that trail's loan is paid off first, the extra amount is added in no trail, and the calculator does not work out what you do with it: keeping it in the offset, putting it into super or spending it would each lead somewhere different. So the figures say nothing about the offset trail after ${point('B')}. The super trail's loan is followed on to ${point('C')} only to show what it still owes. With a cushion, the cushion trail is followed after ${point('B')} only to work out how its loan could be paid off.`
				}
			]
		},
		{
			heading: 'About what is compared',
			items: [
				{
					id: 'superAndOffsetOnly',
					title: 'Super and the mortgage offset only.',
					text: 'Investing outside super, paying off other debts and keeping cash are not compared.'
				},
				{
					// In place of the line that said a path through the offset first and then super is not worked out:
					// the optional third trail is that path.
					id: 'cushionTrail',
					title: 'What the cushion trail leaves out.',
					text: "The optional cushion trail fills its cushion once and then holds that amount. Taking money out of the cushion and refilling it, a cushion that grows, and moving money from the offset into super later are not worked out. Each would change that trail's dates and amounts."
				},
				{
					id: 'agePension',
					title: 'The Age Pension and Centrelink.',
					text: "How super and money in an offset are counted from Age Pension age is not worked out. For someone who will claim the Age Pension, the real difference between the trails can be larger or smaller than shown. Services Australia's Financial Information Service explains how each is counted."
				},
				{
					id: 'onePerson',
					title: 'One person.',
					text: "One salary and one person's super. Splitting contributions with a spouse is not counted."
				},
				{
					id: 'lifeEvents',
					title: 'No life events.',
					text: 'No pay rise beyond wage growth, no break from work, no change of job, no change to the loan. When something changes, run it again with the new figures.'
				},
				{
					id: 'startMonth',
					title: 'The start month.',
					// Step 11 (the owner, 2026-11-23, NEW, approved): "waits until the July after", in place of the old comparison.
					text: 'The first salary rise comes on the first 1 July after the month you use the calculator, so a run started in May has its first rise that July, and one started in August waits until the July after.'
				}
			]
		}
	];
}

/**
 * Why the TTR payments are worked at the maximum (step 17's H1, NEW, approved by the owner 2026-11-26):
 * the last sentence of "Paying off the super trail's loan." in "How this calculator works" and,
 * since step 21 of the simple version (approved by the owner 2026-11-28), of the TTR line in "How
 * the sums are done", so the preset is explained with the results (ASIC 2022/603, 7(1)(e), (g)).
 */
function ttrMaximumWhy(f: Facts): string {
	return `The maximum is used because it shows how few years super could take; any amount from ${f.ttrMinimum} to ${f.ttrMaximum} a year is allowed while you work, and smaller payments would take more years.`;
}

function sums(f: Facts): string[] {
	return [
		'One loan rate, one super return, one wage-growth figure and one price-growth figure for every year.',
		'Your salary, the extra amount and any salary sacrifice already in place rise by the wage-growth figure each 1 July.',
		`After ${f.rulesYear} the cap grows by the wage-growth figure, in steps of ${f.capStep}, starting from ${f.cap}. The pay above which an employer need not pay the ${f.superGuarantee} moves with it.`,
		"Tax thresholds stay at today's dollar amounts.",
		'Take-home pay is worked back to a salary for one job with the tax-free threshold claimed. Where more than one salary fits, the lowest is used.',
		'What you could spare from each pay is worked back the same way to a before-tax amount a year. Where more than one amount fits, the lowest is used.',
		'What goes into the offset is the extra amount less the tax it bears at year end, spread evenly over the year.',
		"Each month, in order: loan interest on what is owed less the offset, then the repayment; then super's return for the month; then the month's new money lands, in every trail.",
		'The loan rate is charged in twelve equal parts. The super return is turned into the monthly rate that compounds back to it.',
		'The loan repayment is the minimum for the years left, and stays the same.',
		// NEW (step 4, a draft for the owner): B and C in place of the comparison; the clearing is gone.
		// Step 6 of the simple version: "(point ● B)", was "(B)".
		`The extra amount is added in every trail up to the month the money in the offset reaches what the offset trail still owes (${point('B')}), or the offset trail's loan is paid off first. From the next month it is added in no trail. The super trail's loan is followed on until its normal repayments alone pay it off (${point('C')}).`,
		// The optional third trail: its assumptions, stated with the results (ASIC 2022/603, 7(1)(f)(iii)).
		`With an offset cushion entered, a third trail is worked out, the cushion trail. The extra amount goes into the offset until the new money there reaches the cushion, then into super. In the month that fills it, only what is needed goes into the offset and the rest goes into super. The cushion is held at the amount entered and is not raised for wages or prices. This trail's loan is paid from super by the rule in the next line, from ${f.preservationAge}, or from the month after the money in the offset and the super together reach what it still owes (${point('D')}) if that comes later. Super pays only what is owed beyond the money in the offset, and the cushion pays the rest.`,
		// Step 17 (F97 item 3, NEW, approved by the owner 2026-11-26): the TTR payments, the tool's
		// assumption about how super is drawn down (ASIC 2022/603, 7(1)(d) second exception), stated.
		// Step 21 (approved by the owner 2026-11-28): followed by why the maximum is used, from How.
		`From ${f.preservationAge}, or from the month after ${point('A')} if that comes later, the super from the extra amount is treated as a transition-to-retirement pension paying the most the law allows, ${f.ttrMaximum} of its balance, on its first day and each 1 July, each payment going on the super trail's loan. Super added after it starts counts from the next 1 July. From ${f.unrestrictedAge}, what is still owed is paid in one payment. ${ttrMaximumWhy(f)}`,
		`Amounts are brought back to today's dollars at the wage-growth figure up to the retirement age, ${f.assumedRetirementAge} if that field is left blank, and at the price-growth figure after it.`
	];
}

/** A paragraph of "How this calculator works". */
export interface HowStep extends Para {
	lead: string;
}

/** "The example." paragraph: "How this calculator works" opens with it. */
export function exampleParagraph(i: ExampleInputs, f: Facts): HowStep {
	return {
		lead: 'The example.',
		// Step 4: no target age (was ", and sets a target age of 60"); NEW: the retirement age left blank.
		text: `A person born in ${monthYear(i.birthMonth)} uses the calculator in ${monthYear(i.today)}, the month they turn ${monthsBetween(i.birthMonth, i.today) / 12}. Take-home pay is ${dollarsAndCents(i.pay.takeHome)} ${A_PAY[i.pay.frequency]}, with no salary sacrifice in place. They still owe ${dollars(i.loanBalance)} on the home loan, with ${i.loanYearsLeft} years left on it. The extra amount is ${dollars(i.extraPerYear)} a year. The four assumptions are the four baselines: loan rate ${percent(i.loanRate)}, super return ${percent(i.superReturn)}, wage growth ${percent(i.wageGrowth)}, price growth ${percent(i.priceGrowth)}. The retirement age is left blank, so ${f.assumedRetirementAge} is used.`
	};
}

function howSteps(x: WorkedFigures, f: Facts): HowStep[] {
	const i = x.inputs;
	const first = x.firstYear;
	const superMonthly = first.intoSuper / 12;
	const offsetMonthly = first.intoOffset / 12;
	const saved = x.secondMonth.superInterest - x.secondMonth.offsetInterest;

	// The wording below fits the example's shape: more than one salary, and an offset that reaches the
	// loan (B) before the loan ends on its own (C). `worked-example-equals-engine` pins that shape, so
	// a change to it fails a test and is not papered over by another phrase.
	return [
		exampleParagraph(i, f),
		{ lead: '1. Check the figures.', text: 'The results wait until every figure is set and is one the calculator can run.' },
		{
			lead: '2. Work back the salary.',
			text: `The ATO's formulas say how much tax an employer withholds from each pay. The calculator finds the salary whose pay, less that tax, is the take-home figure. Here more than one salary fits, from ${dollarsAndCents(x.salary.lowest)} to ${dollarsAndCents(x.salary.highest)} a year, because tax is withheld in whole dollars. It uses the lowest: ${dollarsAndCents(x.salary.used)}. If you enter what you could spare from each pay, the same formulas then find the before-tax amount a year that takes that much out of each pay: here ${dollarsAndCents(x.spare.perPay)} ${A_PAY[x.spare.frequency]} stands for ${dollars(i.extraPerYear)} a year.`
		},
		{
			lead: '3. Work out the loan repayment.',
			text: `The monthly payment that clears ${dollars(i.loanBalance)} in ${i.loanYearsLeft} years at ${percent(i.loanRate)} is ${dollarsAndCents(x.repayment)}. It is the same in both trails and never changes.`
		},
		{
			lead: "4. Work out each year's amounts.",
			text: `For ${financialYear(first.financialYear)} the cap is ${dollars(first.cap)}. The employer's ${f.superGuarantee} of the salary is ${dollarsAndCents(first.employer)}, which leaves room for ${dollarsAndCents(first.room)}, so the whole ${dollars(first.tested)} is used. In the super trail ${f.contributionsTax} tax comes off: ${dollars(first.intoSuper)} a year reaches super, ${dollarsAndCents(superMonthly)} a month. In the offset trail the ${dollars(first.tested)} is pay, and bears ${dollarsExact(first.taxOnAmount)} of income tax and Medicare levy: ${dollars(first.intoOffset)} a year reaches the offset, ${dollarsAndCents(offsetMonthly)} a month. Each 1 July the salary rises by ${percent(i.wageGrowth)} and the extra amount with it: ${dollars(x.secondYear.asked)} in ${financialYear(x.secondYear.financialYear)}.`
		},
		{
			lead: '5. Run both trails, a month at a time.',
			text: `In ${monthYear(x.firstMonth.date)} a month's interest on ${dollars(i.loanBalance)} is ${dollarsExact(x.firstMonth.interest)}. After the repayment, ${dollarsAndCents(x.firstMonth.owed)} is owed in both trails. Then the month's money lands: ${dollarsAndCents(superMonthly)} in super in one trail, ${dollarsAndCents(offsetMonthly)} in the offset in the other. In ${monthName(x.secondMonth.date)} the super trail's loan is charged ${dollarsAndCents(x.secondMonth.superInterest)}. The offset trail's loan is charged on ${dollarsAndCents(offsetMonthly)} less, ${dollarsAndCents(x.secondMonth.offsetInterest)}: the first ${dollarsAndCents(saved)} of interest saved. Super earns a month's share of ${percent(i.superReturn)} a year. This repeats for ${x.months} months.`
		},
		{
			// NEW (step 4, a draft for the owner): in place of steps 6 to 8 and "What stops early".
			lead: 'When the extra amount stops.',
			// Step 6 of the simple version: "(point ● B)", was "(B)".
			text: `In this example the money in the offset reaches what the offset trail still owes in ${monthYear(x.b)} (${point('B')}). From the next month the extra amount is added in neither trail, and the run goes on to ${monthYear(x.c)} (${point('C')}), when the loan's normal repayments alone pay it off.`
		},
		{
			lead: 'The optional third trail.',
			text: 'This example has no offset cushion, so it follows two trails. With one, the same sums also run the cushion trail. Its extra amount goes into the offset, as in the offset trail, until the new money there reaches the cushion, and into super, as in the super trail, from then on. In the month that fills it, only what is needed goes into the offset and the rest goes into super. The cushion stays in the offset and goes on cutting the interest. The extra amount stops in the same month as in the other two.'
		},
		{
			// Step 17 (F97 item 3, NEW, approved by the owner 2026-11-26, with the owner's change: every
			// amount in the dollars of its own day, and the first payment in today's dollars beside it).
			// The 7(1)(g) explanation of the TTR payments, with the 4% to 10% range.
			lead: "Paying off the super trail's loan.",
			text: `In this example the pension starts in ${monthYear(x.payingOff.start)}, the month the example turns ${f.preservationAge}. Every amount in this paragraph is in the dollars of its own day. The pension starts with ${dollars(x.payingOff.superAtStart)} of super from the extra amount, and ${dollars(x.payingOff.owedAtStart)} is still owed. The first payment, ${f.ttrMaximum} of the balance, is ${dollars(x.payingOff.first.ofTheDay)} in the dollars of ${monthYear(x.payingOff.start)} (${dollars(x.payingOff.first.today)} in today's dollars). Payments follow each 1 July, ${f.ttrMaximum} of the balance then, while the loan's normal repayments carry on. After ${x.payingOff.count} payments the repayments pay off the rest in ${monthYear(x.payingOff.paidOff)}. ${ttrMaximumWhy(f)}`
		}
	];
}

/** An age at the end of a month, as the page gives it: "59 and 11 months", "62". */
interface AgeAt {
	years: number;
	months: number;
}

/** What the scenario line says the pay is: the take-home pay each pay, or the salary a year. */
export type ScenarioPay = { kind: 'takeHome'; amount: number; frequency: PayFrequency } | { kind: 'salary'; amount: number };

/**
 * The scenario as the line over a chart states it (step 4; in the second person since step 6). Rates
 * are fractions of one. `age` is in whole years at the start month; `retirementAge` is the one the
 * visitor entered, or null when the field was left blank.
 */
export interface ScenarioWords {
	age: number;
	start: YearMonth;
	pay: ScenarioPay;
	loanBalance: number;
	loanYearsLeft: number;
	extraPerYear: number;
	loanRate: number;
	superReturn: number;
	wageGrowth: number;
	existingSacrificePerYear: number;
	/** The offset cushion entered; left out when it is blank or $0. */
	cushion?: number;
	retirementAge: number | null;
}

const yearsLeftWords = (years: number) => (years === 1 ? '1 year' : `${years} years`);

/**
 * Sentences of the "Five examples" paragraphs and the lines under each chart that the walk quotes
 * too (step 5 of the simple version), typed once here so the two never differ. Since step 6 each
 * mark is named "point ● A" (`point.ts`).
 */
const LINES_SAY = 'Solid lines show what the extra amount has built in each trail. Dashes and dots show what each trail still owes on the loan.';
const A_IS = `${point('A', true)} is the month the super from the extra amount reaches what the super trail still owes.`;
const B_IS = `${point('B', true)} is the month the money in the offset reaches what the offset trail still owes.`;
const C_IS = `${point('C', true)} is the month the loan is paid off by its normal repayments alone.`;
const AT_B_IS = `The two trails are set side by side at ${point('B')}. Up to ${point('B')} both have taken the same money from pay. From ${point('B')} the extra amount goes into neither trail, and the offset trail is followed no further: its money could pay its loan out. The chart follows what the super trail still owes on to ${point('C')}.`;
/** The cushion trail's two marks on the chart, and where it is set beside the other two, for the same two places. */
const DIAMOND_IS = 'The diamond is the month the cushion is full.';
const D_IS = `${point('D', true)} is the month the money in the offset and the super from the extra amount together reach what the cushion trail still owes.`;
const CUSHION_AT_B = `The cushion trail is set beside the other two at ${point('B')}: it has taken the same money from pay by then, and its lines stop there too.`;
/**
 * The shaded years, two paragraphs (step 6 of the simple version, the owner's words, NEW, approved
 * 2026-11-22), in place of "The shaded years are 60 to 65, set out under "When super can be used"."
 * The ages, the 4% and the 10% are read from the rules. The walk's chart step quotes them too.
 * Step 17 (F97 item 3, NEW, approved by the owner 2026-11-26): the second paragraph points to the
 * new part, "The results count those payments, and give the month the loan would then be paid off."
 */
const shadedYears = (f: Facts): [string, string] => [
	`The shaded years are ${f.preservationAge} to ${f.unrestrictedAge}. From ${f.preservationAge}, super can be used on the loan once you stop working in a job. If you retire, or leave one of your jobs, the super built up to that day can be taken, all of it or in parts, then or later. Starting work again does not change that: only what a new job pays into super after that day stays locked, until you leave that job too or turn ${f.unrestrictedAge}.`,
	`If you keep working without leaving a job, super can be drawn only as a transition-to-retirement (TTR) pension: each year at least ${f.ttrMinimum} and at most ${f.ttrMaximum} of its balance. That is why ${f.preservationAge} to ${f.unrestrictedAge} is shaded: drawn this way, paying off what the super trail still owes can take more than one year. The results count those payments, and give the month the loan would then be paid off. From ${f.unrestrictedAge} the limit ends, and super can be taken in any amount, whether you work or not.`
];
/** The words that open the "At B" line, which the walk's hint sits on. */
const AT_POINT_B = `At ${point('B')}`;
/** The B line's last sentence, which the walk's hint sits on. */
const OFFSET_ANY_TIME = 'Money in the offset can be used on the loan at any time.';
/** The words of the today's-dollars line that the walk's hint sits on. */
const TODAYS_DOLLARS_TERM = "today's dollars (present values)";

/**
 * Two stories under "From 60 to 64, once you retire or leave a job, the super built up to that day
 * can be taken in any amount." in the walk's hint (the owner's words, 2026-11-16; recovered word for word in
 * step 5 of the simple version). Leaving a job counts from 60 even when another job goes on or starts
 * later: the super built up to that day is freed, and what is paid in after it is locked again (ATO,
 * conditions of release, "ceases one employment arrangement but continues in another"). Freed super
 * "may be cashed at any time" (SIS reg 6.20), and going back to work does not lock it again (ATO GN
 * 2019/1, the Bridget example): Pete's "then or later". The ages are read from the rules: 60 plus
 * one, 60 plus two, and 65. The names are repeated, never a pronoun.
 * Step 11 (the owner, 2026-11-23, NEW, approved): "can be taken in any amount" in both stories (was
 * "in one payment", left from the old clearing), as the sentence above them has said since step 6.
 */
function leaveAJobStories(f: Facts): { name: string; text: string }[] {
	const sixty = Number(f.preservationAge);
	return [
		{
			name: 'Sam',
			text: `Sam is ${sixty + 1} and has two jobs. Sam leaves one and keeps the other. The super built up to that day can be taken in any amount. What the job Sam kept pays into super after that day stays locked until Sam leaves that job too, or turns ${f.unrestrictedAge}.`
		},
		{
			name: 'Pete',
			text: `Pete retires at ${sixty + 1} and starts a new job at ${sixty + 2}. The super built up to the day Pete retired can be taken in any amount, then or later. What the new job pays into super stays locked until Pete leaves it, or turns ${f.unrestrictedAge}.`
		}
	];
}

/**
 * The words under each chart (step 4 of the simple version, 2026-11-19): the owner's drafts from the
 * step's brief, every one NEW, to be judged on the page. Each line is built from the engine's
 * figures by one function in `description.ts`; the A and B lines are built alike, so they mirror.
 * 60 and 65 are read from the rules. The one change from the brief is "(present values)" in the
 * today's-dollars line: ASIC Instrument 2022/603, s 7(1)(f)(iv), asks that the present value be
 * named as such, and the summary box that said so is gone.
 */
/**
 * An example's name: its place among the examples, counted from 1 (step 6 of the simple version). Typed
 * once: the heading over each example chart and the walk's tab for the same example.
 */
const exampleName = (n: number) => `Example ${n}`;

/** Two of the walk's boxes start with the same words in every example. */
const SCENARIO_BOX =
	"The first line of the results: the figures the run is worked out from, read back in one sentence. Here they are the example's; in the calculator they are the figures you set. Nothing in this walk can be changed.";
const SUPER_TOWARD_LOAN = `A part for the super trail, because only super has rules on when and how it can be taken out. From ${FACTS.preservationAge}, or from the month after ${point('A')} if that comes later, it counts the TTR payments that could pay off what the super trail still owes if you keep working, and gives the month the loan would then be paid off. It also gives the one payment that could do it if you retire or leave a job then.`;

const DESCRIBE = {
	heading: 'Five examples',
	/** The heading over each example's chart, under "Five examples" (step 6). */
	example: exampleName,
	/** The paragraphs above the example charts. The today's-dollars line follows them. */
	intro: (f: Facts): string[] => [
		`Each chart follows one extra amount a year, before tax, down two trails, and in ${exampleName(5)} down a third, the cushion trail. In the super trail it is salary sacrificed into super. In the offset trail it is taken as pay and put in the mortgage offset. In the cushion trail it goes into the offset until the offset holds the cushion, then into super. ${LINES_SAY}`,
		`${A_IS} ${B_IS} ${C_IS}`,
		'In the offset trail the money in the offset cuts the interest charged, so its loan falls faster and less money is needed to equal it.',
		AT_B_IS,
		`${exampleName(5)} has an offset cushion, so its chart has two more marks. ${DIAMOND_IS} ${D_IS} ${CUSHION_AT_B}`,
		...shadedYears(f)
	],
	/**
	 * The scenario, in the second person, over every chart: the examples' and the results' (step 6
	 * of the simple version, the owner's words, NEW, approved 2026-11-22). It replaced both "The
	 * scenario: ..." and "Your scenario: ...". The salary in place of the take-home pay when a salary
	 * was entered; the salary sacrifice already in place after the first sentence when it is not $0;
	 * the retirement age at the end when one was entered.
	 * Step 11 (the owner, 2026-11-23, NEW, approved): with a retirement age the last sentence has one
	 * "and", before the retirement age (was "..., and wages growing 3.7% a year, and a retirement age
	 * of 63."); and a super return under zero reads "super losing 1.5% a year after fees and tax" (was
	 * "a super return of a loss of 1.5% a year ...").
	 */
	scenario: (w: ScenarioWords): string => {
		const pay = w.pay.kind === 'takeHome' ? `your take-home pay is ${dollarsAndCents(w.pay.amount)} ${A_PAY[w.pay.frequency]}` : `your salary is ${dollars(w.pay.amount)} a year before tax`;
		const sacrifice = w.existingSacrificePerYear > 0 ? ` You already salary sacrifice ${dollars(w.existingSacrificePerYear)} a year.` : '';
		const loan = `a loan rate of ${percentTyped(w.loanRate)}`;
		const growth = w.superReturn < 0 ? `super losing ${percentTyped(-w.superReturn)} a year after fees and tax` : `a super return of ${percentTyped(w.superReturn)} a year after fees and tax`;
		const wages = `wages growing ${percentTyped(w.wageGrowth)} a year`;
		const assumed = w.retirementAge === null ? `${loan}, ${growth}, and ${wages}` : `${loan}, ${growth}, ${wages}, and a retirement age of ${w.retirementAge}`;
		// With a cushion the run follows three trails, and this line is the record of what was entered.
		const through = !w.cushion ? 'through one trail or the other' : `through one of three trails, one of them with an offset cushion of ${dollars(w.cushion)}`;
		return `You are ${w.age} in ${monthYear(w.start)}, and ${pay}.${sacrifice} You owe ${dollars(w.loanBalance)} on your home loan, with ${yearsLeftWords(w.loanYearsLeft)} left. You look at putting an extra ${dollars(w.extraPerYear)} a year before tax toward owning your home, ${through}. The figures assume ${assumed}.`;
	},
	/**
	 * What each example shows, one sentence each, in the order of the examples (`examples.ts`).
	 * Typed here, and checked against each example's run by `description-what-it-shows-is-true`.
	 */
	shows: (f: Facts): string[] => [
		`${point('A', true)} comes just before ${f.preservationAge}, before super can be used on the loan. ${point('B', true)} comes after ${f.preservationAge}. The loan alone runs on to 70.`,
		`With a small loan and a large extra amount, ${points('A', 'B')} come seven months apart, both well before ${f.preservationAge}. The loan alone ends at 62.`,
		`With a low super return and a high loan rate, the super from the extra amount has not reached what the super trail owes by ${point('B')}, so the chart has no ${point('A')}.`,
		`With a small extra amount, ${point('A')} comes after ${f.preservationAge}, inside the shaded years, and ${point('B')} just after ${f.unrestrictedAge}.`,
		`${exampleName(1)} with an offset cushion of $50,000, and nothing else changed. The cushion is full at 51 and 7 months. With these figures ${point('D')} comes after ${point('A')} and before ${point('B')}; with other figures the order can differ.`
	],
	/** A, with the access rule when A comes before 60 (`superAccessWords`, typed once). */
	a: (date: YearMonth, age: AgeAt, built: number, owed: number, before60: boolean, f: Facts) =>
		`${point('A', true)}, ${monthYear(date)}, at ${ageWords(age.years, age.months)}: the super from the extra amount, ${dollars(built)}, reaches what the super trail still owes, ${dollars(owed)}.${before60 ? ` ${access(f)[0]}` : ''}`,
	/** No A: by B the super from the extra amount has not reached the super trail's loan. */
	noA: (built: number, owed: number) => `No ${point('A')}: by ${point('B')}, the super from the extra amount, ${dollars(built)}, has not reached what the super trail still owes, ${dollars(owed)}.`,
	b: (date: YearMonth, age: AgeAt, offset: number, owed: number) =>
		`${point('B', true)}, ${monthYear(date)}, at ${ageWords(age.years, age.months)}: the money in the offset, ${dollars(offset)}, reaches what the offset trail still owes, ${dollars(owed)}. ${OFFSET_ANY_TIME}`,
	/** B when the offset trail's loan is paid off by its repayments before the offset reaches it. */
	bPaidOff: (date: YearMonth, age: AgeAt) =>
		`${point('B', true)}, ${monthYear(date)}, at ${ageWords(age.years, age.months)}: the offset trail's loan is paid off by its normal repayments before the money in the offset reaches it.`,
	atB: (offset: number, offsetOwes: number, built: number, superOwes: number) =>
		`${AT_POINT_B}: the offset trail has ${dollars(offset)} in the offset and owes ${dollars(offsetOwes)}. The super trail has ${dollars(built)} in super from the extra amount and owes ${dollars(superOwes)}.`,
	/** The third trail at B, beside the other two: a sentence after `atB`, when it is drawn. */
	atBCushion: (offset: number, built: number, owes: number) =>
		` The cushion trail has ${dollars(offset)} in the offset and ${dollars(built)} in super from the extra amount, and owes ${dollars(owes)}.`,
	/**
	 * The month the cushion is full: the balance in the account, and that balance in today's dollars, as
	 * the chart draws it. It goes on to say the balance stays there, because its amount in today's
	 * dollars, which the lines after this one give, keeps falling.
	 */
	cushionFull: (date: YearMonth, age: AgeAt, entered: number, today: number) =>
		`Cushion full, ${monthYear(date)}, at ${ageWords(age.years, age.months)}: the new money in the offset reaches the cushion of ${dollars(entered)}, ${dollars(today)} in today's dollars. From then on the extra amount goes into super, and the balance in the offset stays at ${dollars(entered)}. Until then the cushion trail is the same as the offset trail.`,
	/**
	 * D: the offset and the super together reach what the cushion trail owes. Reaching it does not pay the
	 * loan off, so each form says what paying it off then would use. `covers` says which money
	 * reaches it: with a small loan one of the two can alone, and the line then gives that one the
	 * credit and still names the other. The access rule follows A's: a sentence before 60, none after.
	 */
	d: (date: YearMonth, age: AgeAt, covers: 'together' | 'offset' | 'super', offset: number, built: number, owed: number, left: number, before60: boolean, f: Facts) => {
		const start = `${point('D', true)}, ${monthYear(date)}, at ${ageWords(age.years, age.months)}: `;
		const locked = before60 ? ` ${access(f)[0]}` : '';
		if (covers === 'offset') {
			return `${start}the money in the offset, ${dollars(offset)}, reaches what the cushion trail still owes, ${dollars(owed)}, without the super from the extra amount, ${dollars(built)}. The loan is not paid off yet: paying it off then would use up all but ${dollars(left)} of the cushion. ${OFFSET_ANY_TIME}`;
		}
		if (covers === 'super') {
			return `${start}the super from the extra amount, ${dollars(built)}, reaches what the cushion trail still owes, ${dollars(owed)}, without the money in the offset, ${dollars(offset)}. The loan is not paid off yet.${locked}`;
		}
		return `${start}the money in the offset, ${dollars(offset)}, and the super from the extra amount, ${dollars(built)}, together reach what the cushion trail still owes, ${dollars(owed)}. The loan is not paid off yet: paying it off then would use the cushion as well as the super, and leave ${dollars(left)}.${locked}`;
	},
	/** No D: by B the offset and the super together have not reached the cushion trail's loan. */
	noD: (offset: number, built: number, owed: number) =>
		`No ${point('D')}: by ${point('B')}, the money in the offset, ${dollars(offset)}, and the super from the extra amount, ${dollars(built)}, together have not reached what the cushion trail still owes, ${dollars(owed)}.`,
	/** The cushion is not full by B: the third trail is the offset trail, and is not drawn. */
	cushionNotFull: (atB: number, atBToday: number, entered: number) =>
		`The cushion is not full by ${point('B')}: the new money in the offset is then ${dollars(atB)}, or ${dollars(atBToday)} in today's dollars, of the ${dollars(entered)} you entered. Up to ${point('B')} the cushion trail is the same as the offset trail, so it is not drawn.`,
	/** The cushion fills in B's own month: the third trail has no length to draw. */
	cushionFullAtB: (date: YearMonth) =>
		`The cushion is full only in the month of ${point('B')}, ${monthYear(date)}. Until then the cushion trail is the same as the offset trail, so it is not drawn.`,
	c: (date: YearMonth, age: AgeAt) => `${point('C', true)}, ${monthYear(date)}, at ${ageWords(age.years, age.months)}: the loan is paid off by its normal repayments alone.`,
	nothing: (date: YearMonth, age: AgeAt) =>
		`With no extra amount there is nothing to follow: the chart shows only the loan, paid off by its normal repayments alone in ${monthYear(date)}, at ${ageWords(age.years, age.months)}.`,
	/** An extra amount was entered, but the cap left no room for any of it in any year (the owner, 2026-11-21). */
	noRoom: (date: YearMonth, age: AgeAt) =>
		`With no room under the cap, none of the extra amount is followed: the chart shows only the loan, paid off by its normal repayments alone in ${monthYear(date)}, at ${ageWords(age.years, age.months)}.`,
	/** `entered`: the visitor typed the retirement age; otherwise it is the rules' 67. */
	todaysDollars: (wageGrowth: number, priceGrowth: number, age: number, entered: boolean) =>
		`Amounts are in ${TODAYS_DOLLARS_TERM}: each is brought back to today at ${percentTyped(wageGrowth)} a year up to ${age}, and at ${percentTyped(priceGrowth)} a year after ${age}. ${entered ? `${age} is the retirement age you entered.` : `${age} is the age ASIC's rules use when no retirement age is given.`}`
};

export const TEXT = {
	/** The page's own words, from `page-text.ts` (step 5n, D1). */
	page: PAGE_TEXT,

	/**
	 * The two views (step 5n). N1 approved by the owner, N2 the owner's choice, 2026-11-12. Both are
	 * buttons: the offline file may hold no link.
	 */
	views: {
		start: 'Start with your own figures',
		/** The second way in, above the examples, which are long on a phone. */
		startEarly: 'Go to your own figures',
		back: 'Back to the introduction'
	},

	/**
	 * The controls drawer on a wide screen (step 8 of the simple version, the owner, 2026-11-22):
	 * "Close" in the drawer, and "Your figures" at the top of the results to open it again. Both
	 * buttons, on screen only.
	 */
	drawer: {
		close: 'Close',
		open: 'Your figures'
	},

	/**
	 * The offline copy's own words: one file opened from the visitor's own computer, in place of
	 * the tool's privacy line (the plan, F46). Approved by the owner in
	 * step 4's plan, 2026-11-02. The second sentence of `about` is the plan's settled claim, word for
	 * word.
	 */
	local: {
		docTitle: `${PAGE_TEXT.heading} - Trial Trail - Local mode`,
		badge: 'Local mode',
		about:
			`This is the offline copy of ${PAGE_TEXT.heading}: one file that runs in your browser from this computer, with no server. It is designed to work entirely offline and contains no code that sends your financial inputs to a server.`,
		disconnect: 'For the most privacy, you can disconnect from the internet before you open this file. It works the same with no connection.',
		/** `release` is the release the file was built from, or null for a development build. */
		from: (release: string | null) =>
			`It comes from Trial Trail, by YEETF. Its source code and every release of this file are published at github.com/kryltsov/trial-trail. This copy: ${release ?? 'a development build, not a release'}.`,
		privacy:
			'Your figures stay on this computer. They are worked out in your browser by this file, which contains no code that sends them anywhere. Nothing is saved: reload the page and every field is blank again.'
	},

	common: {
		yours: {
			heading: 'Your own figures',
			// NEW (step 4): six figures (the super balance went), 10 to set, the retirement age optional (was the break-even sentence).
			intro: 'Six figures only you know, and an offset cushion you may leave blank. Each starts blank. Drag a slider, or type an exact figure in the box beside it. The results are worked out once all 10 figures on this page are set. The retirement age may be left blank.'
		},
		assumptions: {
			heading: 'Assumptions',
			// NEW (step 4): "and a retirement age you may leave blank".
			intro: 'Four figures nobody knows in advance, and a retirement age you may leave blank. Each starts blank. "About this figure" explains it and offers figures you can use, or you can type your own.',
			/** On paper, in place of the line above: a sheet has nothing to press. */
			paperIntro: 'Four figures nobody knows in advance, and a retirement age you may leave blank. How each button figure was worked out is explained in the calculator, under "About this figure".'
		},
		notSet: 'Not set',
		about: 'About this figure',
		aboutFor: (label: string) => `About this figure: ${label}`,
		close: 'Close',
		/** The drawer's top part (the plan, F61 item 13, approved by the owner on 2026-11-04). */
		yourFigure: (shown: string) => `Your figure: ${shown}`,
		yourFigureNotSet: 'Your figure: not set',
		ownFigureFoot: 'This is your own figure. The calculator has nothing to fill in here.',
		aboveButtons: 'One press fills the field and closes this panel. You can also close it and type your own figure.',
		use: { low: 'Use the low', baseline: 'Use the baseline', high: 'Use the high' } as Record<PresetName, string>,
		howWorkedOut: 'How it was worked out:',
		sliderStops: (end: string) => `The slider stops at ${end}. The figure typed is the one used.`
	},

	pay: {
		legend: 'How often you are paid',
		options: { monthly: 'Monthly', fortnightly: 'Fortnightly' } as Record<PayFrequency, string>,
		short: 'how often you are paid',
		label: (frequency: PayFrequency | null) => (frequency === null ? FIELD_WORDS.takeHome.label : `Take-home pay, ${A_PAY[frequency]}`)
	},

	/** The line under the salary sacrifice field, with the take-home form only. */
	salary: {
		notYet: 'Your salary before tax shows here once your take-home pay, how often you are paid, and any salary sacrifice already in place are set.',
		workedBack: (salary: number) => `Worked back from your take-home pay: a salary of ${dollars(salary)} a year before tax.`
	},

	/**
	 * The take-home field's two forms, each with a link in its hint to the other (the plan, F61 item
	 * 12, approved by the owner on 2026-11-04). The take-home form's words are `fields.takeHome`.
	 */
	payForm: {
		toSalary: { before: 'Or', link: 'enter your salary before tax instead' },
		toTakeHome: { before: 'Or', link: 'enter your take-home pay instead' },
		salary: {
			label: 'Salary before tax, a year',
			short: 'your salary before tax',
			hint: "From your contract or payslip, before any salary sacrifice, not counting your employer's super.",
			drawer: (f: Facts) => [
				{
					text: `Your salary for a year, before tax and before any salary sacrifice is taken out. Your employment contract or payslip shows it. If your contract gives a package that includes super, take the super out first: a package of ${f.packageWithSuper} with ${f.superGuarantee} super is a salary of ${f.packageSalary}.`
				},
				{ text: 'The calculator uses it as it is and works out the tax from it. It still asks how often you are paid, to show what the extra amount takes out of each pay.' },
				{ text: "If you would rather start from what lands in your account, choose 'enter your take-home pay instead' in this field's hint." }
			]
		} as FieldWords
	},

	fields: FIELD_WORDS,

	/**
	 * The month of birth's two lists and its refusals (step 5k, the owner, 2026-11-10). The label,
	 * hint and drawer are `fields.birthMonth`. The engine gives one code for a month of birth out of
	 * range; `birthMonthProblem` (`view.ts`) tells the three apart.
	 */
	birthMonth: {
		/** What each list shows before anything is chosen. */
		emptyMonth: 'Month',
		emptyYear: 'Year',
		/** Each list's name, as a screen reader speaks it. */
		monthName: 'Month of birth',
		yearName: 'Year of birth',
		/** The twelve months, January first. */
		months: Array.from({ length: 12 }, (_, i) => monthName({ year: 2000, month: i + 1 })),
		refused: {
			afterToday: () => 'That month and year of birth is after this month.',
			under: (f: Facts) => `With that month and year of birth you are under ${f.youngestAge} today. The calculator takes anyone aged ${f.youngestAge} to ${f.lastAgeBefore} today.`,
			over: (f: Facts) =>
				`With that month and year of birth you reach ${f.preservationAge} this month or before it, as a birthday counts from the first of its month. The calculator takes anyone aged ${f.youngestAge} to ${f.lastAgeBefore} today.`
		} satisfies Record<'afterToday' | 'under' | 'over', (f: Facts) => string>
	},

	/**
	 * The line under the extra amount's hint, once the salary and the salary sacrifice already in
	 * place are known (the plan, F61 item 3, approved by the owner on 2026-11-02). The year, the cap
	 * and the room are the engine's, for the financial year the run starts in.
	 */
	room: {
		left: (year: number, cap: number, room: number, f: Facts) =>
			`Room left under the ${dollars(cap)} cap in ${financialYear(year)}: ${dollars(room)}. Your employer's ${f.superGuarantee} and the salary sacrifice already in place use the rest.`,
		none: (year: number, cap: number, f: Facts) =>
			`No room left under the ${dollars(cap)} cap in ${financialYear(year)}: your employer's ${f.superGuarantee} and the salary sacrifice already in place use all of it.`,
		/** With no salary sacrifice in place (the owner, 2026-11-04, F62 item 3; the second in step 5b's plan). */
		leftEmployerOnly: (year: number, cap: number, room: number, f: Facts) =>
			`Room left under the ${dollars(cap)} cap in ${financialYear(year)}: ${dollars(room)}. Your employer's ${f.superGuarantee} uses the rest.`,
		noneEmployerOnly: (year: number, cap: number, f: Facts) => `No room left under the ${dollars(cap)} cap in ${financialYear(year)}: your employer's ${f.superGuarantee} uses all of it.`
	},

	/**
	 * The extra amount's two forms, each with a link in its hint to the other, and the lines under
	 * the field that say what one form's figure is in the other (the plan, F61 item 14; words
	 * approved in step 5b's plan on 2026-11-04). The main form is what you could spare from each
	 * pay; the year form's words are `fields.extraPerYear`.
	 */
	extraForm: {
		toYear: { before: 'Or', link: 'enter a before-tax amount a year instead' },
		toSpare: { before: 'Or', link: 'enter what you could spare from each pay instead' },
		spare: SPARE_WORDS,
		label: (frequency: PayFrequency | null) => (frequency === null ? SPARE_WORDS.label : `Extra you could spare, ${A_PAY[frequency]} (after tax)`),
		lines: {
			spareNotYet: 'The before-tax amount this stands for shows here once your pay, how often you are paid, and any salary sacrifice already in place are set.',
			// Step 19 (the owner, 2026-11-27; the fortnightly words NEW, approved 2026-11-28): the amount a
			// pay, by the frequency the field's label names ("a fortnight" when paid fortnightly; was always
			// "a month").
			spareStandsFor: (perPay: number, perYear: number, frequency: PayFrequency) =>
				`As salary sacrifice, that is ${dollars(perPay)} ${A_PAY[frequency]} before tax, ${dollars(perYear)} a year.`,
			spareBand: (lowest: number, highest: number) =>
				`More than one before-tax amount takes that much out of each pay, from ${dollars(lowest)} to ${dollars(highest)} a year, because tax is withheld in whole dollars. The calculator uses the lowest.`,
			spareOverRoom: (perYear: number, room: number, roomPerPay: number, frequency: PayFrequency) =>
				`As salary sacrifice, that is ${dollars(perYear)} a year before tax, more than the room left under the cap. The calculator uses the room, ${dollars(room)} a year, which takes ${dollarsAndCents(roomPerPay)} out of each ${EACH_PAY[frequency]} pay.`,
			spareTooMuch: 'That is more than salary sacrifice could take out of your pay.',
			yearNotYet: 'What this takes out of each pay shows here once your pay, how often you are paid, and any salary sacrifice already in place are set.',
			yearTakes: (perPay: number, frequency: PayFrequency) => `As salary sacrifice, it takes ${dollarsAndCents(perPay)} out of each ${EACH_PAY[frequency]} pay.`,
			yearOverRoom: (roomPerPay: number, frequency: PayFrequency) =>
				`That is more than the room left under the cap. The calculator uses the room, which takes ${dollarsAndCents(roomPerPay)} out of each ${EACH_PAY[frequency]} pay.`
		}
	},

	results: {
		heading: 'Results',
		// Step 4: the break-even sentence went with the break-even return.
		setCount: (set: number, of: number) => `${set} of ${of} figures are set. The results are worked out once all ${of} are.`,
		/** In place of the count and the list, beside the open drawer on a wide screen (step 8b of the simple version, approved by the owner, 2026-11-22). */
		setCountBeside: (set: number, of: number) => `${set} of ${of} figures are set. Set them on the right; the results appear once all ${of} are.`,
		stillToSet: 'Still to set:',
		outside: 'Outside what the calculator can run:',

		pay: {
			heading: 'What it takes out of your pay',
			headStart: (intoSuper: number, intoOffset: number) =>
				`From each $1,000 of the extra amount this year, ${dollars(intoSuper)} reaches super and ${dollars(intoOffset)} reaches the offset.`,
			payslip: (tested: number, perPay: number, frequency: PayFrequency, perYear: number) =>
				`In the super trail, ${dollars(tested)} a year before tax takes ${dollarsAndCents(perPay)} out of each ${EACH_PAY[frequency]} pay, by the ATO's withholding formulas. Over a year that is ${dollars(perYear)}.`,
			/** Only with a cushion: which of the two ways the cushion trail follows, before its cushion is full and after. */
			cushionDrawn: (full: YearMonth) =>
				`Until the cushion is full, in ${monthYear(full)}, the cushion trail puts the extra amount in the offset, as the offset trail does. From then on it puts it into super, as the super trail does.`,
			cushionNotFull: `Up to ${point('B')} the cushion trail puts the extra amount in the offset, as the offset trail does: the cushion is not full before then.`,
			yearEnd: (atYearEnd: number, aMonth: number, between: number, cushion: boolean) =>
				`Worked out at year end, the cost is ${dollars(atYearEnd)} a year. The offset trail puts that same ${dollars(atYearEnd)} into the offset, ${dollarsAndCents(aMonth)} a month, so ${allTrails(cushion)} cost the same.${between > 0 ? ` The ${dollars(between)} between the two figures is settled in the tax return.` : ''}`,
			repayment: (repayment: number, cushion: boolean) => `Your minimum loan repayment is ${dollarsAndCents(repayment)} a month, the same in ${allTrails(cushion)}.`
		},

		about: 'About this run',

		/**
		 * Paying off the super trail's loan from super (step 17 of the simple version, F97 item 3). Every
		 * sentence NEW, approved by the owner on 2026-11-26 as the step's plan wrote it (P0 to P9, and
		 * P4b, the chart note, the owner's own addition). Built by `paying-off.ts` from the engine's
		 * `superPaysLoan`. Amounts are in today's dollars; 60, 65 and 10% are read from the rules. The
		 * part is about the super trail alone, because only super has rules on taking it out: it states
		 * dates, counts and amounts, and compares nothing between the trails (RG 36.24).
		 */
		payingOff: {
			/** P0. */
			heading: "Paying off the super trail's loan",
			/**
			 * P1: the start, the tool's assumption stated with the result (7(1)(f)(iii)). When the start is
			 * named as the month after the super from the extra amount reaches what is owed, "with that
			 * super" (NEW, approved by the owner 2026-11-26), so the sentence does not say it twice.
			 */
			start: (date: YearMonth, from: PayingOffFrom, f: Facts) =>
				`If you keep working, super can go toward the loan from ${f.preservationAge} only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in ${monthYear(date)}, ${startWords(from, f)}, with ${from === 'afterUndrawnA' ? 'that super' : 'the super from the extra amount'}, and pays the most it can, ${f.ttrMaximum} of its balance, on that day and on each 1 July, each payment going on the loan.`,
			/** P2: one line of the list of payments; `rest` when it is only what was still owed. */
			payment: (date: YearMonth, amount: number, rest: boolean) => `${monthYear(date)}: ${dollars(amount)}${rest ? ', what was still owed' : ''}`,
			/** P3, by the repayments after the last TTR payment. */
			byRepayments: (count: number, date: YearMonth, age: AgeAt) =>
				`After ${count === 1 ? 'this 1 TTR payment' : `these ${count} TTR payments`}, the loan's normal repayments pay off the rest in ${monthYear(date)}, at ${ageWords(age.years, age.months)}.`,
			/** P3, by the last TTR payment. */
			byLastPayment: (count: number, date: YearMonth, age: AgeAt) =>
				`${count === 1 ? 'This 1 TTR payment pays' : `These ${count} TTR payments pay`} off the loan in ${monthYear(date)}, at ${ageWords(age.years, age.months)}.`,
			/** P3, with one payment of the rest from 65. */
			atUnrestricted: (amount: number, date: YearMonth, age: AgeAt, f: Facts) =>
				`${fromSixtyFive(f)}: one payment of ${dollars(amount)} in ${monthYear(date)} pays off the rest, at ${ageWords(age.years, age.months)}.`,
			/**
			 * P3 in the one case no run of the examples reaches (the payment at 65 is all the super there
			 * is, and the repayments pay off the rest). NEW, not yet approved: listed in the step's report.
			 */
			atUnrestrictedThenRepayments: (amount: number, date: YearMonth, paidOff: YearMonth, age: AgeAt, f: Facts) =>
				`${fromSixtyFive(f)}: one payment of ${dollars(amount)} in ${monthYear(date)} goes on the loan, and the loan's normal repayments pay off the rest in ${monthYear(paidOff)}, at ${ageWords(age.years, age.months)}.`,
			/** P4, the other way from the start (the owner's D8). */
			otherWay: (amount: number, date: YearMonth) =>
				`If you retire or leave a job then instead, the super built up to that day can be taken in any amount: one payment of ${dollars(amount)} in ${monthYear(date)} could pay off what the super trail still owes.`,
			/** P4b, the owner's own sentence (2026-11-26). */
			chartNote: "The chart does not show these payments: its super trail's dashed line is the loan on its normal repayments alone.",
			/** P5, the start at 65 or over, in place of P1 to P4. */
			unrestrictedStart: (date: YearMonth, from: PayingOffFrom, amount: number, age: AgeAt, f: Facts) =>
				`${access(f)[3]} The calculator assumes one payment in ${monthYear(date)}, ${startWords(from, f)}, of ${dollars(amount)} from the super from the extra amount: what the super trail still owes then. The loan is paid off that month, at ${ageWords(age.years, age.months)}.`,
			/** P6, the loan paid off by its own repayments before super can go toward it. */
			paidOffFirst: `The loan is paid off by its normal repayments alone at ${point('C')}, before super can go toward it, so no payment from super is worked out.`,
			/** P7, no A with an extra amount. */
			noA: `The super from the extra amount does not reach what the super trail still owes before ${point('C')}, so no payment from super is worked out.`,
			/** P9, closing every case with an amount. */
			todaysDollars: "These amounts are in today's dollars, worked out as above."
		},

		/**
		 * "Paying off the cushion trail's loan", the same part for the third trail, only when the chart draws
		 * it (`cushionPayingOffWords`). Super pays what is owed beyond the money in the offset, and the
		 * cushion the rest. It opens by saying what point D is and is not. `fromCushion` is null when the
		 * repayments leave nothing for the cushion to pay.
		 */
		payingOffCushion: {
			heading: "Paying off the cushion trail's loan",
			/** The goal month, on the chart as D, or after B and so not on it. */
			d: (date: YearMonth) =>
				`${point('D', true)}, ${monthYear(date)}, is the month the money in the offset and the super from the extra amount would together be enough to pay off this loan. It is not the month the loan is paid off.`,
			dAfterB: (date: YearMonth) =>
				`The money in the offset and the super from the extra amount together reach what the cushion trail still owes in ${monthYear(date)}, after ${point('B')}, so the chart has no ${point('D')}. That is not the month the loan is paid off.`,
			start: (date: YearMonth, from: CushionPayingOffFrom, f: Facts) =>
				`If you keep working, super can go toward the loan from ${f.preservationAge} only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in ${monthYear(date)}, ${cushionStartWords(from, f)}, with the super from the extra amount, and pays the most it can, ${f.ttrMaximum} of its balance, on that day and on each 1 July, each payment going on the loan. The cushion stays in the offset until it covers what is left.`,
			/** One line of the list; `rest` when it is only what was still owed beyond the offset. */
			payment: (date: YearMonth, amount: number, rest: boolean) => `${monthYear(date)}: ${paidAmount(amount)}${rest ? ', what was still owed beyond the money in the offset' : ''}`,
			byRepayments: (count: number, date: YearMonth, age: AgeAt, fromCushion: number | null) =>
				`After ${count === 1 ? 'this 1 TTR payment' : `these ${count} TTR payments`}, the loan's normal repayments ${repaymentsEnd(date, age, fromCushion)}`,
			byLastPayment: (count: number, date: YearMonth, age: AgeAt, fromCushion: number) =>
				`${count === 1 ? 'This 1 TTR payment brings' : `These ${count} TTR payments bring`} what is owed down to what the offset holds in ${monthYear(date)}, at ${ageWords(age.years, age.months)}. ${cushionPays(fromCushion)}`,
			atUnrestricted: (amount: number, date: YearMonth, age: AgeAt, fromCushion: number, f: Facts) =>
				`${fromSixtyFive(f)}: one payment of ${paidAmount(amount)} in ${monthYear(date)} brings what is owed down to what the offset holds, at ${ageWords(age.years, age.months)}. ${cushionPays(fromCushion)}`,
			atUnrestrictedThenRepayments: (amount: number, date: YearMonth, paidOff: YearMonth, age: AgeAt, fromCushion: number | null, f: Facts) =>
				`${fromSixtyFive(f)}: one payment of ${paidAmount(amount)} in ${monthYear(date)} goes on the loan, and the loan's normal repayments ${repaymentsEnd(paidOff, age, fromCushion)}`,
			/** One payment at 65 or over, with no TTR payment before it. `from` is null when it falls after the start month. */
			unrestrictedStart: (date: YearMonth, from: CushionPayingOffFrom | null, amount: number, age: AgeAt, fromCushion: number, f: Facts) =>
				`${access(f)[3]} The calculator assumes one payment in ${monthYear(date)}${from ? `, ${cushionStartWords(from, f)},` : ''} of ${paidAmount(amount)} from the super from the extra amount: what the cushion trail still owes then beyond the money in the offset. The loan could then be paid off that month, at ${ageWords(age.years, age.months)}, with ${paidAmount(fromCushion)} from the cushion.`,
			/** The same when that payment is all the super there is, and does not bring the loan down to the offset. */
			unrestrictedNotEnough: (date: YearMonth, from: CushionPayingOffFrom | null, amount: number, paidOff: YearMonth, age: AgeAt, fromCushion: number | null, f: Facts) =>
				`${access(f)[3]} The calculator assumes one payment in ${monthYear(date)}${from ? `, ${cushionStartWords(from, f)},` : ''} of ${paidAmount(amount)}, all the super from the extra amount there is then. The loan's normal repayments then ${repaymentsEnd(paidOff, age, fromCushion)}`,
			/** No payment at any age: the offset covers what is owed in the start month. */
			noPayment: (start: YearMonth, from: CushionPayingOffFrom, age: AgeAt, fromCushion: number | null, f: Facts) =>
				`In ${monthYear(start)}, ${cushionStartWords(from, f)}, the money in the offset covers what the cushion trail still owes, so no payment from super is worked out. ${
					fromCushion === null
						? `The loan's normal repayments ${repaymentsEnd(start, age, null)}`
						: `The loan could be paid off that month, at ${ageWords(age.years, age.months)}, with ${paidAmount(fromCushion)} from the cushion.`
				}`,
			/** No payment at any age, and the offset covers what is owed only in a later month. */
			noPaymentThenRepayments: (start: YearMonth, from: CushionPayingOffFrom, paidOff: YearMonth, age: AgeAt, fromCushion: number | null, f: Facts) =>
				`In ${monthYear(start)}, ${cushionStartWords(from, f)}, there is no super from the extra amount left to pay with, so no payment from super is worked out. The loan's normal repayments ${repaymentsEnd(paidOff, age, fromCushion)}`,
			otherWay: (amount: number, date: YearMonth, offset: number) =>
				`If you retire or leave a job then instead, the super built up to that day can be taken in any amount: one payment of ${dollars(amount)} in ${monthYear(date)}, with the ${paidAmount(offset)} in the offset, could pay off what the cushion trail still owes.`,
			chartNote: `The chart does not show these payments: its cushion trail's broken line is the loan with no payment from super, up to ${point('B')}.`,
			/** The offset alone covers what is owed, at any age; `atD` when that is in D's month and D is on the chart. */
			offsetFirst: (offset: number, owed: number, date: YearMonth, atD: boolean, age: AgeAt) =>
				`The money in the offset, ${paidAmount(offset)}, reaches what the cushion trail still owes, ${paidAmount(owed)}, in ${monthYear(date)}${atD ? ` (${point('D')})` : ''}, at ${ageWords(age.years, age.months)}, without any super. The loan could be paid off that month with ${paidAmount(owed)} from the cushion, so no payment from super is worked out.`,
			loanEnds: (date: YearMonth, age: AgeAt) =>
				`The cushion trail's loan is paid off by its normal repayments in ${monthYear(date)}, at ${ageWords(age.years, age.months)}, without any super, so no payment from super is worked out.`,
			noGoal:
				"The cushion trail's loan is paid off by its normal repayments before the money in the offset and the super from the extra amount together reach what it still owes, so no payment from super is worked out."
		},

		/**
		 * One of the statements that stay with the results (7(1)(f)), under the chart's lines, beside the
		 * today's-dollars line and the lawful statement. Removed in step 4 with the summary box's notes,
		 * restored by the owner on 2026-11-22 (step 5 of the simple version), word for word as approved.
		 * 60 is read from the rules; the return is the one entered, as typed.
		 */
		twoThings: (superReturn: number, f: Facts): Para => ({
			lead: 'Two things the figures do not show.',
			text: `Money in super generally cannot be taken out before ${f.preservationAge}. Money in an offset can be taken out at any time. And the super return is held at ${returnWords(superReturn)} every year: no market fall is shown, and a real return differs from year to year.`
		}),

		/** The slim bar that stays on a narrow screen while the fields are on it. */
		bar: {
			missing: (set: number, of: number) => `${set} of ${of} figures set.`,
			seeMissing: 'See what is left',
			/** NEW (step 4): the two compared figures went with the comparison. */
			set: 'The results are worked out.',
			seeResults: 'See the results',
			refused: 'A figure is outside what the calculator can run.',
			seeRefused: 'See which'
		}
	},

	/**
	 * The words on the five charts. The owner approved each in step 3b's plan on 2026-10-12. A
	 * low-to-high range is called scenarios wherever it appears, never a forecast and never chances.
	 */
	charts: {
		common: {
			tableFold: 'The same figures as a table',
			todaysDollars: "Today's dollars",
			yourAge: 'Your age',
			readHint: 'Point at or touch the chart to read a month. With a keyboard, move to the chart and use the arrow keys. Page Up and Page Down move a year.',
			/** A month named in a readout: "Age 55 and 11 months", and "Age 45, today" at the start. */
			ageSaid: (years: number, months: number, today: boolean) => `Age ${ageWords(years, months)}${today ? ', today' : ''}`,
			/** Step 6 of the simple version: "This is point ● A.", was "This is the month marked A." */
			atMarker: (letter: PointLetter) => `This is ${point(letter)}.`,
			readName: (title: string) => `Month read on the chart: ${title}`,
		},

		headStart: {
			title: (year: number) => `From each $1,000 of the extra amount, ${financialYear(year)}`,
			rows: { super: TRAIL.super, offset: TRAIL.offset } as Record<TrailName, string>,
			reaches: (trail: TrailName, amount: number) => (trail === 'super' ? `${dollars(amount)} reaches super` : `${dollars(amount)} reaches the offset`),
			tax: (trail: TrailName, amount: number) => (trail === 'super' ? `${dollars(amount)} contributions tax` : `${dollars(amount)} income tax and Medicare levy`),
			columns: ['Trail', 'Before tax', 'Tax', 'Reaches the trail'],
			/** Under the two bars, only with a cushion: the row the cushion trail follows. */
			cushionDrawn: `${TRAIL.cushion}: the offset trail's row until the cushion is full, then the super trail's row.`,
			cushionNotFull: `${TRAIL.cushion}: the offset trail's row up to ${point('B')}.`,
			tableRows: { super: `${TRAIL.super} (contributions tax)`, offset: `${TRAIL.offset} (income tax and Medicare levy)` } as Record<TrailName, string>,
			spoken: (year: number, intoSuper: number, superTax: number, intoOffset: number, offsetTax: number) =>
				`From each $1,000 of the extra amount in ${financialYear(year)}: ${dollars(intoSuper)} reaches super and ${dollars(superTax)} is contributions tax. ${dollars(intoOffset)} reaches the offset and ${dollars(offsetTax)} is income tax and Medicare levy.`
		},

		/**
		 * The simple version's chart (the design log, step 3, 2026-11-17):
		 * only the key, the across axis of an example, the hover line and the slider's name. Each was
		 * marked NEW for the owner in step 3's plan. No sentence under the chart: the owner writes it.
		 */
		simple: {
			/** One for each line, by its id. The two loans' lines are told apart by pattern as well as colour (step 3c). */
			key: {
				superTested: 'Super trail: super from the extra amount',
				offset: 'Offset trail: money in the offset',
				superLoan: 'Super trail: still owed (dashes)',
				offsetLoan: 'Offset trail: still owed (dots)'
			},
			/** The across axis of an example's chart, and the first column of every one's table. */
			age: 'Age',
			/** Each line's name in the hover line and as its table column. */
			lines: {
				superTested: 'Super from the extra amount',
				superLoan: 'Super trail still owes',
				offset: 'Money in the offset',
				offsetLoan: 'Offset trail still owes'
			},
			/** "Age 59 and 11 months. Super from the extra amount $165,809. Super trail still owes $164,728." */
			readout: (age: string, figures: { name: string; value: number }[]) => [`${age}.`, ...figures.map((figure) => `${figure.name} ${dollars(figure.value)}.`)].join(' '),
			readName: 'Month read on the chart',
			/**
			 * With the third trail drawn: a key of one row for each trail, and a shorter hover line, the
			 * same for all three, so it keeps to four lines on a phone.
			 */
			withCushion: {
				key: {
					super: `${TRAIL.super}: into super`,
					offset: `${TRAIL.offset}: into the offset`,
					cushion: `${TRAIL.cushion}: into the offset until the cushion is full, then into super`
				},
				keyNote: 'Solid: what the extra amount has built. Broken: what each trail still owes.',
				/** The diamond's label on the chart. */
				full: 'Cushion full',
				/** Before the cushion is full the offset trail and the cushion trail are the same. */
				names: { ...TRAIL, same: `${TRAIL.offset} and cushion trail` },
				readout: (age: string, trails: { name: string; built: number; owed: number }[]) =>
					[`${age}.`, ...trails.map((trail) => `${trail.name}: ${dollars(trail.built)} built, ${dollars(trail.owed)} owed.`)].join(' '),
				atFull: 'The cushion is full.'
			},
			/** NEW (step 4): an example chart's slider name. */
			exampleReadName: (n: number, of: number) => `Month read on the chart, example ${n} of ${of}`,
			describe: DESCRIBE
		}
	},

	/**
	 * The line under the title that is on paper only. A printed page is a record of one use, so it
	 * says what was run and when the rules were checked. The tool never reads the clock: `start` is
	 * the month the page handed it.
	 */
	paper: {
		record: (start: YearMonth, f: Facts) => `A printed record of one run of this calculator, worked out for ${monthYear(start)}. Rules for ${f.rulesYear}, last checked ${f.rulesChecked}.`,
		noResult: (start: YearMonth, f: Facts) =>
			`Printed in ${monthYear(start)} before a result was worked out: a figure is not set, or is outside what the calculator can run. Rules for ${f.rulesYear}, last checked ${f.rulesChecked}.`
	},

	/**
	 * The walk through the results (step 5 of the simple version, 2026-11-22): a drawer on the
	 * introduction that shows the results the calculator gives for each of the examples, drawn by
	 * the calculator's own code. Every word was listed in step 5's plan and approved there by the owner:
	 * NEW unless marked reused. The teaching is in hints on the part's own words, shown in the walk only.
	 * The 7(1)(f) statements are never in a hint.
	 *
	 * Step 13 (the owner, 2026-11-24): no steps. Each tab shows the example's whole result in one
	 * scroll, and each old step's title and description is a filled box just above the part it explains
	 * (the owner's rule of 2026-11-15, no grey boxes in the walk, gave way to filled boxes).
	 * Back, Next and "Step 1 of 7" went (the owner's explicit removal); the drawer's title is the
	 * button's words.
	 */
	walk: {
		/** By the button, under the example charts. Step 13 (the owner, NEW, approved 2026-11-24). */
		line: 'You can walk through the results for the five examples above, shown in full as the calculator shows them, with a note above each part on what it shows, so the results for your own figures are easier to read.',
		/** Reused: approved 2026-11-09. Since step 13 the drawer's title too. */
		button: 'Walk through the examples',
		/** The tab list's name, heard by a screen reader. */
		tabs: 'The five examples',
		/** A tab's label: the example's name, the same words as the heading over its chart (step 6). */
		tab: exampleName,
		/**
		 * Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" left the
		 * results and is the last part of the Example 1 tab, its figures being that example's. Its box
		 * (NEW, approved; the title revised the same day, so it does not repeat the assumptions' "How
		 * the sums are done"), and the line that ends the other tabs (NEW, approved).
		 */
		how: {
			title: 'The sums, step by step',
			description: [
				"The sums behind every part above, in the order they are done, with this example's figures carried through. They are shown once, here: the other examples use the same sums with their own figures."
			]
		},
		howPointer: 'The sums, step by step, are shown once, at the end of Example 1.',
		/**
		 * Each box's title and words, by the part it sits above, in the results' order (`explainer.ts`).
		 * Examples 1 to 4 show these; Example 5, with its cushion, shows `cushionSteps` in place of the
		 * ones it names, and the rest of these.
		 */
		steps: {
			scenario: {
				title: 'The scenario',
				description: [SCENARIO_BOX]
			},
			chart: {
				title: 'The chart',
				description: [`Under it, the chart follows the extra amount down both trails, month by month, from the start to ${point('C')}. ${LINES_SAY} This example has no offset cushion. With one, the chart also draws the cushion trail, from the month its cushion is full, with its own ${point('D')}, as in ${exampleName(5)}.`, ...shadedYears(FACTS)]
			},
			marks: {
				title: points('A', 'B', true),
				description: [`Under the chart, a line for each letter, first ${points('A', 'B')}. ${A_IS} ${B_IS} Each line gives the month, the age then, and both amounts.`]
			},
			later: {
				title: `${AT_POINT_B}, then ${point('C')}`,
				description: [`The last two lines: both trails side by side at ${point('B')}, then ${point('C')}. ${C_IS}`]
			},
			statements: {
				title: 'Three statements with the results',
				// Step 13 (the owner, NEW, approved 2026-11-24): in the page's order since step 12, the
				// today's-dollars line first (was "... two things the figures do not show, how every
				// amount above is measured, and ...").
				description: [
					"Under the lines, three statements that stay with the results: how every amount above is measured, two things the figures do not show, and a statement ASIC's rules require with the results."
				]
			},
			// Step 17 (F97 item 3, NEW, approved by the owner 2026-11-26).
			// The title: "Super toward the loan" (NEW, approved by the owner 2026-11-26, was "Paying off the
			// super trail's loan", the same words as the part's heading just under it).
			payingOff: {
				title: 'Super toward the loan',
				description: [
					`${SUPER_TOWARD_LOAN} With an offset cushion, the cushion trail has a part like this of its own, as in ${exampleName(5)}.`
				]
			},
			pay: {
				title: 'The cost in pay',
				description: [
					'The next part of the results: what the extra amount takes out of pay in the super trail, what the offset trail puts in the offset from the same pay, and the loan repayment both trails make. Its small chart shows what reaches each trail from each $1,000, after tax.'
				]
			},
			about: {
				title: 'Notes on this run',
				description: [
					'The last part of the results, shown only when the figures need a note, such as more than one salary fitting the take-home pay, or a year with less room under the cap than the extra amount.'
				]
			}
		},
		/** The boxes of an example whose chart draws the cushion trail, where they differ from `steps`, and the two only it has. */
		cushionSteps: {
			scenario: {
				title: 'The scenario',
				description: [SCENARIO_BOX, `This example is ${exampleName(1)} with one more figure, an offset cushion. Nothing else is changed.`]
			},
			chart: {
				title: 'The chart',
				description: [
					`Under it, the chart follows the extra amount down all three trails, month by month, from the start to ${point('C')}. ${LINES_SAY}`,
					`${DIAMOND_IS} Until then the cushion trail is the same as the offset trail, and one pair of lines shows both. From the diamond the cushion trail has its own two lines, up to ${point('B')}, and its own ${point('D')}. The chart is in today's dollars, so the diamond sits lower than the amount of the cushion, which is the balance in the account.`,
					...shadedYears(FACTS)
				]
			},
			cushion: {
				title: `The cushion full, then ${point('D')}`,
				description: [
					"The next two lines are the cushion trail's. The first, with the diamond as its bullet, gives the month the cushion is full, the age then, and the amount in the offset, in the dollars of that month and in today's dollars. From then on the extra amount goes into super.",
					`${D_IS} It counts both, because this trail puts the extra amount in both. It is not the month the loan is paid off: paying it off then would use the cushion as well as the super, if the super can be used on the loan then.`,
					// "In this example ..." is checked against its run by `walk-boxes-are-true-of-their-example`.
					`Where ${point('D')} falls depends on the figures. In this example it comes after ${point('A')} and before ${point('B')}. With other figures it can come before both of them. It can also come after ${point('B')}, and the chart then has no ${point('D')}.`
				]
			},
			later: {
				title: `${AT_POINT_B}, then ${point('C')}`,
				description: [`The last two lines: all three trails side by side at ${point('B')}, then ${point('C')}. ${C_IS}`]
			},
			payingOff: {
				title: 'Super toward the loan',
				description: [`${SUPER_TOWARD_LOAN} The cushion trail has a part like this of its own, just below.`]
			},
			payingOffCushion: {
				title: 'Super and the cushion toward the loan',
				description: [
					`The cushion trail's own part, by the same rules. It opens by saying what ${point('D')} is not: the month the loan is paid off. From ${FACTS.preservationAge}, or from the month after ${point('D')} if that comes later, it counts the TTR payments that could bring what the cushion trail still owes down to what the offset holds, if you keep working, and gives that month. The cushion stays in the offset until then, and could pay the rest. It also gives the one payment that, with the money in the offset, could pay off the loan if you retire or leave a job then.`
				]
			},
			pay: {
				title: 'The cost in pay',
				description: [
					'The next part of the results: what the extra amount takes out of pay in the super trail, what the offset trail puts in the offset from the same pay, which of those two ways the cushion trail follows before and after its cushion is full, and the loan repayment all three trails make. Its small chart shows what reaches super and the offset from each $1,000, after tax, and the line under it says which row the cushion trail follows.'
				]
			}
		},
		/**
		 * The hints, each on words of a line under the chart. `term` is the words the hint sits on, read
		 * from the same constant the line is built from, so a hint cannot lose its place; `paragraphs`
		 * is what its box holds.
		 */
		hints: {
			/** On "reaches" in the A and B lines: the same box on both, so the two mirror. */
			reaches: {
				term: 'reaches',
				paragraphs: [
					{
						text: "Reaches: is as much as, or more than. From that month the trail's own money would be enough to pay out what that trail still owes on the loan, if it can be used on the loan then.",
						strong: 'Reaches'
					}
				]
			},
			/** On the A line's "Before 60, ..." (A before 60 only): the other three sentences of "When super can be used", quoted, with Sam and Pete (reused). */
			access: {
				term: access(FACTS)[0],
				paragraphs: [
					{ text: access(FACTS)[1], strong: 'retire or leave a job', stories: leaveAJobStories(FACTS) },
					{ text: access(FACTS)[2], strong: 'transition-to-retirement (TTR) pension' },
					{ text: access(FACTS)[3], strong: `From ${FACTS.unrestrictedAge}` }
				]
			},
			/** On the B line's last sentence. */
			offset: {
				term: OFFSET_ANY_TIME,
				paragraphs: [
					{
						text: `The offset is a bank account linked to the loan. The money in it stays yours: it can be taken out, or put on the loan, in any month, at any age. While it is there, interest is charged only on what is owed less the money in the offset. At ${point('B')} it is as much as what is still owed, so it could pay the loan out that month.`,
						strong: 'offset'
					}
				]
			},
			/** On "At B" (reused: the "Five examples" paragraph). */
			atB: {
				term: AT_POINT_B,
				paragraphs: [{ text: AT_B_IS, strong: `side by side at ${point('B')}` }]
			},
			/** Its second paragraph, where the chart draws the cushion trail. */
			atBCushion: { text: CUSHION_AT_B },
			/** On the today's-dollars line: the example's own money in the offset at B, in today's dollars and in the dollars of B's month. With the cushion trail drawn two trails have money there, so it says whose. */
			todaysDollars: (inOffsetToday: number, inOffsetThen: number, b: YearMonth, three: boolean) => ({
				term: TODAYS_DOLLARS_TERM,
				paragraphs: [
					{
						text: `Today's dollars are what an amount would be worth now. Wages and prices rise over the years, so a dollar years from now buys less than a dollar does now, and each amount above is brought back to what it is worth now. That lets amounts from different years be set side by side. In this example, the ${dollars(inOffsetToday)} ${three ? 'the offset trail has ' : ''}in the offset at ${point('B')} is ${dollars(inOffsetThen)} in the dollars of ${monthYear(b)}.`,
						strong: "Today's dollars"
					}
				]
			})
		}
	},

	problems: PROBLEMS,
	flags: FLAGS,

	statements: {
		limits: {
			heading: 'What this calculator leaves out, and what that does',
			groups: limitations
		},
		assumptions: {
			heading: 'The assumptions behind these figures',
			intro: [
				{ text: 'Each is one of four kinds.' },
				{ lead: 'Your input:', text: 'a figure you set.' },
				{ lead: 'Rule:', text: 'fixed by law, shown with the date it was checked.' },
				{ lead: 'Historical figure:', text: 'something that was measured.' },
				{ lead: 'Modelling assumption:', text: 'a choice this calculator makes about the future or about how the sums are done.' }
			] as Para[],
			classes: { input: 'Your input', rule: 'Rule', historical: 'Historical figure', modelling: 'Modelling assumption' },
			columns: ['Figure', 'Value', 'Kind'],
			fromButton: (name: PresetName) => `Modelling assumption: the ${name} button, which you chose. It is worked out from historical figures.`,
			fromAsic: "Modelling assumption: ASIC's default rate, which you chose.",
			/** NEW (step 4): the retirement age row when the field is left blank. */
			retirementBlank: (age: string) => `${age} (left blank)`,
			retirementBlankKind: "Modelling assumption: ASIC's default, used when the field is left blank.",
			/** The extra amount's value in its spare form (step 5b's plan, approved 2026-11-04). */
			spareValue: (shown: string, perYear: number) => `${shown} (as salary sacrifice, ${dollars(perYear)} a year before tax)`,
			sumsHeading: 'How the sums are done',
			sums,
			history: [
				{ name: `The average rate borrowers paid in ${FACTS.rateToday.month} (RBA table F6)`, value: FACTS.rateToday.rate },
				{ name: 'Wage growth over the 20 years the button figures come from', value: `about ${HISTORY.wageGrowth} a year` }
			]
		},
		rules: {
			heading: 'The rules, and when they were checked',
			/**
			 * The intro, in its two sentences. Step 20 of the simple version (the owner, 2026-11-28): the
			 * second is set in bold on screen and on paper, words unchanged; it is the line that stays on
			 * the results once "How this calculator works" (whose last line it also was) moved to the walk.
			 */
			lead: 'Fixed by law, so they are not fields.',
			checked: (f: Facts) => `Rules for ${f.rulesYear}, last checked ${f.rulesChecked}.`,
			intro: (f: Facts) => `Fixed by law, so they are not fields. Rules for ${f.rulesYear}, last checked ${f.rulesChecked}.`,
			columns: ['Rule', 'Value', 'Source', 'Checked'],
			names: {
				concessionalCap: 'Cap on before-tax super contributions, a year',
				concessionalCapStep: 'The step the cap moves in when it is indexed',
				superGuaranteeRate: 'What your employer has to pay into super',
				maximumContributionBase: 'Pay above which an employer need not pay it',
				maximumContributionBaseStep: 'How that figure is rounded in later years (read off the published figure, not confirmed in the law)',
				contributionsTax: 'Tax on before-tax contributions, taken in the fund',
				residentTaxScales: `Resident income tax rates, ${FACTS.rulesYear}, and from ${FACTS.lowestRateNextFrom}`,
				medicareLevy: 'Medicare levy',
				medicareLevyFullFrom: `Income from which the full levy applies (the ${FACTS.previousYear} figure: none is published for ${FACTS.rulesYear})`,
				lowIncomeTaxOffset: 'Low income tax offset',
				division293Threshold: 'Income plus contributions above which Division 293 applies (flagged, not worked out)',
				lowIncomeSuperTaxOffset: 'Low income super tax offset (flagged, not worked out)',
				preservationAge: 'Age from which super can generally be reached',
				ttrMaximumDraw: 'The most a transition-to-retirement pension can pay in a year',
				/** Approved by the owner on 2026-11-07 (step 5c). */
				ttrMinimumDraw: `The least a transition-to-retirement pension has to pay in a year, under ${FACTS.unrestrictedAge}`,
				unrestrictedAccessAge: 'Age at which that limit ends',
				/** NEW (step 4): the rule moved into the rules file, so it is a row of this table. */
				assumedRetirementAge: "Retirement age used for today's dollars when none is entered (ASIC's assumed retirement age)",
				withholdingScale: "The ATO's formulas for tax withheld from pay (Scale 2)",
				paysPerYear: 'Pays in a year'
			},
			/** The connecting words inside a rule's value. */
			values: {
				bracket: (rate: string, over: string) => `${rate} above ${over}`,
				scaleFrom: (year: string, brackets: string) => `From ${year}: ${brackets}.`,
				scaleFor: (year: string, brackets: string) => `${year}: ${brackets}.`,
				lowIncomeTaxOffset: (full: string, upTo: string, second: string, at: string, nilFrom: string) => `${full} up to ${upTo}, falling to ${second} at ${at} and to nil from ${nilFrom}`,
				superOffsetRate: (rate: string) => `${rate} of a year's before-tax contributions.`,
				superOffsetFor: (year: string, maximum: string, incomeLimit: string) => `${year}: up to ${maximum}, for an income of ${incomeLimit} or less.`,
				superOffsetFrom: (year: string, maximum: string, incomeLimit: string) => `From ${year}: up to ${maximum}, for an income of ${incomeLimit} or less.`,
				bands: (count: number) => `${count} bands of weekly pay`
			}
		}
	},

	how: {
		heading: 'How this calculator works',
		intro: 'The sums, in the order they are done, with one example carried through.',
		steps: howSteps,
		foot: (f: Facts) => `Rules for ${f.rulesYear}, last checked ${f.rulesChecked}.`
	},
};
