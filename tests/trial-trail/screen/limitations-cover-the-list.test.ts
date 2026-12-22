import { describe, it, expect } from 'vitest';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';

/**
 * ASIC Instrument 2022/603, section 7(1)(f)(ii): "a clear and prominent explanation of the impact
 * of any significant limitation". The list starts from the plan's "Not in v1" (section 4) and
 * adds F11, F24, F28, F30 and "no market fall is shown" (F20). The owner added the low income
 * super tax offset on 2026-10-12, in step 3b's plan. Step 4 of the simple version (2026-11-19) took
 * out "Clearing the loan" with the clearing, and rewrote "After the extra amount stops" for B and C.
 * The optional third trail replaced "Two trails only." and "A mix of the two is not shown.".
 */
describe('The limitations cover the list, each with what it does', () => {
	const facts = factsFrom();
	const groups = TEXT.statements.limits.groups(facts);
	const items = groups.flatMap((group) => group.items);
	const byId = new Map(items.map((item) => [item.id, item]));

	const owed: [string, string][] = [
		['noAccess', 'the offset can be reached and super cannot'],
		['noMarketFall', 'F20: no market fall is shown'],
		['pensionPart', 'F97 item 3: the TTR payments are worked on the super from the extra amount alone'],
		['fees', 'F13: fees outside the return'],
		['division293', 'Not in v1: Division 293'],
		['lowIncomeSuperOffset', 'the owner, 2026-10-12: the low income super tax offset is not counted'],
		['carryForward', 'Not in v1: carry-forward concessional amounts'],
		['capLater', 'F10 and F24: the cap in later years starts from the lowest figure'],
		['employer', 'F11: the employer\'s ceiling'],
		['lawUnchanged', 'RG 276.198: rules as legislated'],
		['thresholds', 'F11: tax thresholds stay at today\'s dollars'],
		['levy', 'Not in v1: the Medicare levy low-income reduction'],
		['help', 'Not in v1: HELP debts'],
		['oneRate', 'Not in v1: a loan rate that changes during the run'],
		['redraw', 'Not in v1: redraw as distinct from offset'],
		['minimumRepayment', 'the minimum repayment only'],
		['extraStops', 'F28 and F30: the extra amount stops, and cash set aside earns nothing'],
		['superAndOffsetOnly', 'Not in v1: investing outside super, other debts, cash'],
		['cushionTrail', 'what the optional third trail leaves out'],
		['agePension', 'Not in v1: the Age Pension and Centrelink'],
		['onePerson', 'Not in v1: spouse splitting'],
		['lifeEvents', 'Not in v1: a life-events model'],
		['startMonth', 'F28: the first salary rise depends on the start month']
	];

	it.each(owed)('%s is there (%s)', (id) => {
		const item = byId.get(id);
		expect(item, `no limitation with the id ${id}`).toBeDefined();
		expect(item!.title.length).toBeGreaterThan(5);
		// A limitation and its effect: more than a label.
		expect(`${item!.title} ${item!.text}`.length).toBeGreaterThan(60);
	});

	it('no limitation is listed twice, and none is there that the list does not name', () => {
		expect(items.map((item) => item.id).sort()).toEqual(owed.map(([id]) => id).sort());
	});

	it('the owner, 2026-10-12: super "generally" cannot be taken out before 60', () => {
		// Step 21 (NEW, approved by the owner 2026-11-28): the conditions named, was "only under the rules above",
		// which since step 20 are not on screen with the results.
		expect(byId.get('noAccess')!.text).toContain('Money in super generally cannot be taken out before 60, and from 60 only under conditions the law sets, such as retiring or turning 65.');
	});

	it("the owner, 2026-10-13 (step 2c): the low income super tax offset, in the owner's words, straight after Division 293", () => {
		const item = byId.get('lowIncomeSuperOffset')!;
		expect(`${item.title} ${item.text}`).toBe(
			'The low income super tax offset is not counted. On a low income the government pays back some or all of the 15% contributions tax, so at those incomes a trail that puts the extra amount into super can be shown lower than it would be. It is flagged from the first year the extra amount would have added to it in the super trail.'
		);
		const aboutSuper = groups.find((group) => group.heading === 'About super')!.items.map((entry) => entry.id);
		expect(aboutSuper.indexOf('lowIncomeSuperOffset')).toBe(aboutSuper.indexOf('division293') + 1);
		// No income limit and no dollar amount: the one figure is the rate, read from the rules file.
		expect(/\$\d/.test(item.text)).toBe(false);
	});

	it('what the cushion trail leaves out, straight after "Super and the mortgage offset only."', () => {
		expect(byId.get('superAndOffsetOnly')).toMatchObject({ title: 'Super and the mortgage offset only.', text: 'Investing outside super, paying off other debts and keeping cash are not compared.' });
		const item = byId.get('cushionTrail')!;
		expect(item.title).toBe('What the cushion trail leaves out.');
		expect(item.text).toBe(
			"The optional cushion trail fills its cushion once and then holds that amount. Taking money out of the cushion and refilling it, a cushion that grows, and moving money from the offset into super later are not worked out. Each would change that trail's dates and amounts."
		);
		const compared = groups.find((group) => group.heading === 'About what is compared')!.items.map((entry) => entry.id);
		expect(compared.indexOf('cushionTrail')).toBe(compared.indexOf('superAndOffsetOnly') + 1);
	});

	it("the owner, 2026-11-04 (F61 items 12 and 14): study loans name the way to the salary form and to the extra amount's year form", () => {
		const item = byId.get('help')!;
		expect(`${item.title} ${item.text}`).toBe(
			"Study loans and other amounts taken from pay are not counted. With any of them the salary worked back from take-home pay is out, and so is the before-tax amount worked back from what you could spare. Choose 'enter your salary before tax instead' in the take-home pay field and type your own salary, and 'enter a before-tax amount a year instead' in the extra amount's field."
		);
	});

	it('the owner, 2026-10-12: the extra amount also stops when the loan is paid off; since step 4 that month is B', () => {
		expect(byId.get('extraStops')!.title).toBe('After the extra amount stops.');
		const text = byId.get('extraStops')!.text;
		expect(text).toContain("From the month after point ● B, when the money in the offset reaches what the offset trail still owes or that trail's loan is paid off first, the extra amount is added in no trail");
		// The limitation's effect, as 7(1)(f)(ii) asks.
		expect(text).toContain('So the figures say nothing about the offset trail after point ● B.');
		expect(text).not.toContain('target age');
		expect(text).not.toContain('grows with every year in between');
	});

	it('the purpose, and that it is not advice, are stated before the fields', () => {
		const before = TEXT.page.before.items.map((item) => `${item.lead} ${item.text}`).join(' ');
		expect(before).toContain('What it is for.');
		expect(before).toContain('It is not financial advice.');
		expect(before).toContain('it does not say which trail to take');
		expect(LAWFUL_STATEMENT.startsWith('This calculator is not intended to be relied on')).toBe(true);
	});

	it('the sums table is headed "How the sums are done" (the owner, 2026-10-12)', () => {
		expect(TEXT.statements.assumptions.sumsHeading).toBe('How the sums are done');
		// Step 4: the clearing's item went with the clearing. Step 17: the TTR payments' line (S1). Then the
		// optional third trail's line.
		expect(TEXT.statements.assumptions.sums(facts)).toHaveLength(14);
	});

	it('the four classes of assumption are named', () => {
		expect(Object.values(TEXT.statements.assumptions.classes)).toEqual(['Your input', 'Rule', 'Historical figure', 'Modelling assumption']);
	});
});
