import { FACTS, type Facts } from './facts.js';

/**
 * The page's own words, around the fields: the title, the heading, the opening, the trail
 * lines, the snapshot and privacy lines, and "Before you start". `text.ts` holds them as
 * `TEXT.page`, the same object, so the tool reads them where it reads every other word.
 *
 * They are in a file of their own (step 5n, the owner's D1, 2026-11-12) so that a page outside the
 * tool can read them without the engine: a host's launcher page reads the tool's name and its "What
 * it is for" sentence from here. `text.ts` imports the worked example, which runs the engine; this
 * file imports only the facts (`page-text-needs-no-engine.test.ts`).
 */

/** A paragraph, with the bold words it may open with. */
export interface Para {
	lead?: string;
	text: string;
}

/**
 * The page's opening, in place of the old lead (the plan, F61 item 7, approved by the owner on
 * 2026-11-03; "and from then the super rules let you start taking it out" on 2026-11-04, F62 item
 * 1). "until the offset could pay off the loan or you reach an age you choose", in place of "to an
 * age you choose", was approved by the owner on 2026-11-11 (step 5l). Each side has
 * its plus and its catch said as plainly as the other's (RG 36.24).
 */
export function openingWords(f: Facts): string[] {
	return [
		`Say you have some spare pay each year. You can put it in your mortgage offset: it cuts the interest on your loan, you can take it out at any time, and once the offset matches what you owe you pay no interest at all. Or you can salary sacrifice it into super: it is taxed at ${f.contributionsTax} on the way in rather than at your own income tax rate, it generally stays there until you are ${f.preservationAge}, and from then the super rules let you start taking it out, to pay off the loan or for anything else.`,
		// NEW (step 4): "until the money in the offset could pay off the loan", was "until the offset could pay off the loan or you reach an age you choose".
		"This calculator tries both with your own figures. It follows the same before-tax amount down each trail, month by month, until the money in the offset could pay off the loan, and shows what each adds up to in today's dollars. It does not say which one to take."
	];
}

/**
 * The trail lines: the two trails every run has, and the optional third, the cushion trail, which a run has
 * only when an offset cushion is entered. The first two (the plan, F61 item 9, approved by the owner on 2026-11-04). Step 16 of the
 * simple version (the owner, NEW, approved 2026-11-25): " -" after each lead, was ":".
 */
export function trailWords(f: Facts): Para[] {
	return [
		{ lead: 'The super trail -', text: `the extra amount is salary sacrificed into super, where it can go toward the loan from ${f.preservationAge}.` },
		{ lead: 'The offset trail -', text: 'the extra amount is taken as pay, taxed, and put in your offset, where it goes toward the loan now.' },
		{
			lead: 'The cushion trail (optional) -',
			text: 'the extra amount goes into your offset, as in the offset trail, until it holds an amount you choose, the cushion. After that it goes into super, as in the super trail.'
		}
	];
}

/**
 * When super can be used (step 5u, the owner's words, 2026-11-16): a list in "Before you start", in
 * both views. Each sentence is typed once, here, with its ages and its share read from the rules,
 * and every other place that states an access rule quotes it from here (the walk's hints, the
 * dates note, the clearing part, the drawers).
 */
export interface SuperAccess {
	heading: string;
	/** Before 60; any amount from 60 to 64 once you retire or leave a job; a TTR pension from 60 to 64; from 65. */
	items: [before: string, leaveAJob: string, ttr: string, from65: string];
}

export function superAccessWords(f: Facts): SuperAccess {
	return {
		heading: 'When super can be used.',
		items: [
			`Before ${f.preservationAge}, super generally cannot be used on the loan.`,
			// Step 6 of the simple version (the owner, NEW, approved 2026-11-22), was "From 60 to 64, super
			// can be taken in one payment once you retire or leave a job.": freed super can be taken in
			// parts as well as whole.
			`From ${f.preservationAge} to ${f.lastAgeBeforeUnrestricted}, once you retire or leave a job, the super built up to that day can be taken in any amount.`,
			// Step 11 (the owner's words, 2026-11-23, NEW, approved), was "... a transition-to-retirement
			// (TTR) pension can pay out up to 10% of its balance a year.": the 4% minimum too, as the
			// shaded years' paragraph has it. "Each full year": in the year a TTR pension starts the
			// minimum is cut by the days left, and is nil from 1 June (the owner, 2026-11-07, register
			// row 18).
			`From ${f.preservationAge} to ${f.lastAgeBeforeUnrestricted}, if you keep working, a transition-to-retirement (TTR) pension pays out at least ${f.ttrMinimum} and at most ${f.ttrMaximum} of its balance each full year.`,
			`From ${f.unrestrictedAge}, super can be taken in any amount, whether you work or not.`
		]
	};
}

/**
 * The tool's name, typed once (step 5r, the owner, 2026-11-14: "Mortgage Offset vs Super", was
 * "Mortgage vs Super"). Every title and sentence a visitor reads that names the tool reads it from
 * here: the heading, both page titles, the offline copy's title and its sentence, and the launcher.
 * The web address, the folder and file names and the code's own names keep "mortgage-vs-super".
 */
const NAME = 'Mortgage Offset vs Super';

/** "What it is for." in "Before you start", the same entry in both forms of the box (below). */
const WHAT_IT_IS_FOR: Para = {
	lead: 'What it is for.',
	// The owner's change, 2026-11-08 (step 5f, N23): the headline names the month the figures are for.
	// The owner's change, 2026-11-13: the comparison said first, then what it shows; super's 15% named, read from the rules.
	text: `Comparing two places for the same part of your pay: your mortgage offset, after income tax, or super, by salary sacrifice, taxed at ${FACTS.contributionsTax} on the way in. For each, it shows when it could pay off your home loan and what it adds up to, under figures and assumptions you set. With an optional cushion, it also follows a third trail: your offset first, up to the amount you choose, then super.`
};

/**
 * "What it is not.", typed once, with its last sentence saying where the limitations are: "under the
 * results" on the introduction, in the calculator's box with no results and on paper; "above" in
 * "About this calculator", which follows them (step 21 of the simple version, NEW, approved by the
 * owner 2026-11-28).
 */
const whatItIsNot = (where: string): Para => ({
	lead: 'What it is not.',
	text: `It is not financial advice. It works out figures and describes them, and it does not say which trail to take. It knows nothing about you beyond the figures you enter, and it leaves out things that matter to a real decision. ${where}`
});

export const PAGE_TEXT = {
	/** The tool's own title names no one; a host may hand in its own (the owner, 2026-11-04). */
	docTitle: `${NAME} - Trial Trail`,
	heading: NAME,
	/** The opening, in place of the old lead. */
	opening: openingWords(FACTS),
	trails: trailWords(FACTS),
	trailsBoth: "Everything else is the same in every trail: your pay, your loan's repayments, and your employer's super.",
	snapshot: 'It is a snapshot of the figures you enter today. After a pay rise or a rate change, enter the new figures and run it again.',
	/**
	 * The tool's own privacy line names no one: anyone can host this code, and "this calculator"
	 * speaks only for the tool (the plan, F61 item 10). A host may hand in its own line in place of
	 * it.
	 */
	privacy:
		'Your figures stay in this browser. They are worked out on your device, and this calculator sends them nowhere and stores none of them. Nothing is saved: reload the page and every field is blank again.',
	before: {
		heading: 'Before you start',
		/**
		 * Step 20 of the simple version (NEW, approved by the owner 2026-11-28): the heading of the
		 * calculator's screen copy once there are results, when it keeps only the two items below.
		 */
		withResults: 'About this calculator',
		/** The introduction's box, the calculator's with no results, and paper. */
		items: [WHAT_IT_IS_FOR, whatItIsNot('They are listed under the results.')] as Para[],
		/**
		 * "About this calculator", the calculator's box once there are results, where it follows the
		 * limitations (step 21 of the simple version, NEW, approved by the owner 2026-11-28).
		 */
		aboutItems: [WHAT_IT_IS_FOR, whatItIsNot('They are listed above.')] as Para[],
		/** Step 5u: after the two items, before the lawful statement. */
		access: superAccessWords(FACTS)
	}
};
