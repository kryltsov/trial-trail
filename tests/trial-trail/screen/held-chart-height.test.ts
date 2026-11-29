import { describe, it, expect } from 'vitest';
import { simpleChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { HELD_CHART_RATIO, heldChartHeight, keptChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';

/**
 * How tall the calculator's chart is drawn while all of its result is held beside the open drawer in
 * one column (step 15 of the simple version, the owner, 2026-11-25), with no browser in it. The held
 * part fills the window below the header, less one spare line of the point lines (the owner): never
 * shorter than the chart's own height for its width (F100's rule), never taller than 4/5 of its width
 * (the owner approved the cap in the plan). Worked out afresh after an event (`heldChartHeight`), and
 * kept between events (`keptChartHeight`): unchanged while the part fits, made just short enough when
 * the lines grow past the spare line, never made taller when they shrink back.
 *
 * The figures are those measured in the plan (2026-11-25): the site's header 64 px; everything held
 * but the drawing ("around") 419 px on the site and 395 offline; a point line 24 px; the chart 1,100
 * wide from 1,920, 1,024 at 1,600 and 796 at 1,280.
 */
const site = { header: 64, around: 419, reserve: 24 };
const offline = { header: 0, around: 395, reserve: 24 };

describe('Worked out afresh', () => {
	it('fills the window less one spare line: 1,920 x 1,080 gives 573, 1,920 x 1,200 gives 693, 2,079 x 1,300 gives 793', () => {
		expect(heldChartHeight({ ...site, window: 1080, width: 1100 })).toBe(573);
		expect(heldChartHeight({ ...site, window: 1200, width: 1100 })).toBe(693);
		expect(heldChartHeight({ ...site, window: 1300, width: 1100 })).toBe(793);
		expect(heldChartHeight({ ...site, window: 900, width: 1024 })).toBe(393);
		expect(heldChartHeight({ ...offline, window: 1080, width: 1100 })).toBe(661);
	});

	it('never shorter than the chart\'s own height for its width: 1,280 x 800 keeps 302', () => {
		expect(simpleChartHeight(796)).toBe(302);
		expect(heldChartHeight({ ...site, window: 800, width: 796 })).toBe(302);
		expect(heldChartHeight({ ...site, window: 400, width: 796 })).toBe(302);
		expect(heldChartHeight({ ...site, window: 400, width: 400 })).toBe(240);
	});

	it('never taller than 4/5 of its width: 636 at 796 wide, 880 at 1,100', () => {
		expect(HELD_CHART_RATIO).toBe(0.8);
		expect(heldChartHeight({ ...site, window: 1400, width: 796 })).toBe(636);
		expect(heldChartHeight({ ...offline, window: 1300, width: 1100 })).toBe(880);
		expect(heldChartHeight({ ...site, window: 5000, width: 1100 })).toBe(880);
	});

	it('whole pixels, rounded down, so the held part never passes the window\'s foot', () => {
		const height = heldChartHeight({ header: 64, around: 419.4, reserve: 24, window: 1080, width: 1100 });
		expect(height).toBe(572);
		expect(Number.isInteger(height)).toBe(true);
		expect(64 + 419.4 + 24 + height).toBeLessThanOrEqual(1080);
	});
});

describe('Kept between events', () => {
	const at1080 = { window: 1080, header: 64, width: 1100 };
	const current = heldChartHeight({ ...site, ...at1080 });

	it('unchanged while the held part fits, including the spare line taken up by a line that wraps', () => {
		expect(current).toBe(573);
		expect(keptChartHeight({ ...at1080, current, around: 419 })).toBe(573);
		expect(keptChartHeight({ ...at1080, current, around: 443 })).toBe(573);
	});

	it('not made taller when the lines shrink back', () => {
		expect(keptChartHeight({ ...at1080, current, around: 395 })).toBe(573);
		expect(keptChartHeight({ ...at1080, current: 549, around: 419 })).toBe(549);
	});

	it('made just short enough when the lines grow past the spare line', () => {
		expect(keptChartHeight({ ...at1080, current, around: 467 })).toBe(549);
		expect(keptChartHeight({ ...at1080, current, around: 467.5 })).toBe(548);
	});

	it('never shorter than the chart\'s own height for its width', () => {
		expect(keptChartHeight({ ...at1080, current, around: 700 })).toBe(418);
	});
});
