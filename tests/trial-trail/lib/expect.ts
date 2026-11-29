import { expect } from 'vitest';

/** The same amount to the cent. */
export function expectCents(actual: number, expected: number, what = 'amount') {
	expect(Math.abs(actual - expected), `${what}: got ${actual}, worked out by hand ${expected}`).toBeLessThan(0.0051);
}

/** The same amount to the dollar, for figures a source publishes in whole dollars. */
export function expectDollars(actual: number, expected: number, what = 'amount') {
	expect(Math.abs(actual - expected), `${what}: got ${actual}, published as ${expected}`).toBeLessThan(0.51);
}
