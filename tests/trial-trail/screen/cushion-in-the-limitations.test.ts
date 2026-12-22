import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * What is still not worked out once a cushion can be entered, and the limitations whose effect reaches
 * the cushion trail as well as one of the other two, each with its effect (ASIC Instrument 2022/603,
 * 7(1)(f)(ii)).
 */
describe('The limitations with the third trail', () => {
	const items = new Map(TEXT.statements.limits.groups(FACTS).flatMap((group) => group.items).map((item) => [item.id, item]));

	it('what the cushion trail leaves out, and what that does', () => {
		expect(items.get('cushionTrail')).toMatchObject({
			title: 'What the cushion trail leaves out.',
			text: "The optional cushion trail fills its cushion once and then holds that amount. Taking money out of the cushion and refilling it, a cushion that grows, and moving money from the offset into super later are not worked out. Each would change that trail's dates and amounts."
		});
	});

	it.each([
		['noMarketFall', 'would leave a trail with money in super lower than shown.'],
		['fees', 'A trail with money in super is then higher than it would be after that fee.'],
		['division293', 'so above that level a trail that puts the extra amount into super is shown higher than it would be.'],
		['lowIncomeSuperOffset', 'so at those incomes a trail that puts the extra amount into super can be shown lower than it would be. It is flagged from the first year the extra amount would have added to it in the super trail.'],
		['thresholds', 'from then on a dollar put in the offset bears more tax.'],
		['oneRate', 'A higher rate later lifts the figure of a trail with money in the offset, and a lower one cuts it.'],
		['extraStops', 'With a cushion, the cushion trail is followed after point \u25CF B only to work out how its loan could be paid off.']
	])('%s', (id, words) => {
		expect(items.get(id)!.text).toContain(words);
	});
});
