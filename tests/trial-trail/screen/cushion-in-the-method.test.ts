import { describe, it, expect } from 'vitest';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { theWorkedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/** "How this calculator works" has one short paragraph on the third trail, before the one on paying off. */
describe('The optional third trail in "How this calculator works"', () => {
	it('every word, and where it sits', () => {
		const steps = TEXT.how.steps(theWorkedExample(), factsFrom());
		expect(steps.at(-1)!.lead).toBe("Paying off the super trail's loan.");
		expect(steps.at(-2)).toEqual({
			lead: 'The optional third trail.',
			text: 'This example has no offset cushion, so it follows two trails. With one, the same sums also run the cushion trail. Its extra amount goes into the offset, as in the offset trail, until the new money there reaches the cushion, and into super, as in the super trail, from then on. In the month that fills it, only what is needed goes into the offset and the rest goes into super. The cushion stays in the offset and goes on cutting the interest. The extra amount stops in the same month as in the other two.'
		});
	});
});
