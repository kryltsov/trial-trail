import { describe, it, expect } from 'vitest';
import { simpleChartWords, simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { stringsIn } from '../lib/screen.js';
import { BARRED, DASHES } from '../lib/words.js';
import { EACH_ALONE, exampleWith, OFFSET_ALONE, onScreen, PAID_OFF_WITH_CUSHION, SUPER_ALONE } from '../lib/cushion-screen.js';

/**
 * Every word the third trail brings, as a visitor gets it, over runs of every shape: none is a word of
 * advice, none calls a trail safe or wise, none puts the third trail between the other two (it can
 * reach its goal month first), and none has a dash.
 */
const RUNS = [
	exampleWith(1, { cushion: 50_000 }),
	exampleWith(1, { cushion: 150_000 }),
	exampleWith(2, { cushion: 20_000 }),
	exampleWith(3, { cushion: 20_000 }),
	exampleWith(3, { cushion: 100_000 }),
	exampleWith(4, { cushion: 100_000 }),
	OFFSET_ALONE,
	SUPER_ALONE,
	EACH_ALONE,
	PAID_OFF_WITH_CUSHION
];

describe("The third trail's words rank nothing", () => {
	const words = [
		...stringsIn(TEXT.fields.cushion),
		...TEXT.fields.cushion.drawer(FACTS).map((paragraph) => paragraph.text),
		TEXT.common.yours.intro,
		TEXT.problems.INPUT_OUT_OF_RANGE.cushion(FACTS),
		...RUNS.flatMap((inputs) => {
			const { model, said } = onScreen(inputs);
			const months = [0, 1, ...(model.cushion ? [model.cushion.index] : []), ...model.markers.map((marker) => marker.index)];
			return [...stringsIn(said), ...stringsIn(simpleChartWords(model, null)), ...months.map((index) => simpleReadoutAt(model, index))];
		})
	];

	it('they are all here', () => {
		for (const start of ['Cushion full,', 'Point \u25CF D,', 'No point \u25CF D:', 'The cushion is not full by', 'The cushion is full only in']) expect(words.some((text) => text.startsWith(start)), start).toBe(true);
	});

	it('no word of advice, and none that calls a trail safe or wise', () => {
		for (const text of words) {
			expect(BARRED.exec(text)?.[0], text).toBeUndefined();
			expect(/\b(safe\w*|wise\w*|secure|smart|risky)\b/i.exec(text)?.[0], text).toBeUndefined();
		}
	});

	it('nothing puts it between the other two', () => {
		for (const text of words) expect(/\b(between|middle|halfway|in-between|compromise|mix|blend)\b/i.exec(text)?.[0], text).toBeUndefined();
	});

	it('no em dash or en dash', () => {
		for (const text of words) expect(DASHES.test(text), text).toBe(false);
	});
});
