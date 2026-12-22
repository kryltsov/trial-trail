import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

/** The README and the rules register tell the same story as the page: two trails, and an optional third. */
const flat = (path: string) => readFileSync(path, 'utf8').replace(/\s+/g, ' ');

describe('The third trail in the README and the rules register', () => {
	it('the README', () => {
		const readme = flat('README.md');
		expect(readme).toContain('or taken as pay and put in the offset. An optional third trail puts it in the offset up to a cushion you choose, then into super.');
		expect(readme).toContain('and 4 rates; a retirement age and an offset cushion if you choose |');
		expect(readme).toContain('A chart of two trails, or three with a cushion, month by month, with the month the money built reaches what is owed in each |');
	});

	it('the register', () => {
		const register = flat('docs/rules-register.md');
		expect(register).not.toMatch(/both trails|neither trail/i);
		expect(register).toContain("The flag's amount is the super trail's. The cushion trail puts the extra amount into super only once its cushion is full");
		expect(register).toContain('The optional cushion trail (December 2026) uses the same payments on its own loan');
	});
});
