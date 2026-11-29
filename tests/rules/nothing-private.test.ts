import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Nothing private goes into this public repository: no path on the author's computer, no local
 * port, no email address, no one's name but the GitHub handle, and none of the names of the
 * private project the calculator was built in. Every text file is read, apart from installed
 * packages, build output and the gitignored folders the data scripts read and write.
 */
const ROOT = process.cwd();
const SKIP = new Set(['node_modules', '.git', 'build-offline', 'release', '.svelte-kit', 'build']);
const SKIP_PATHS = ['docs/raw', 'docs/data', 'package-lock.json', 'tests/rules/nothing-private.test.ts'];
const TEXT = /\.(ts|js|mjs|svelte|css|html|md|json|txt|yml|yaml)$|^(LICENSE|\.gitignore|\.gitattributes)$/;

function walk(dir: string): string[] {
	const out: string[] = [];
	for (const name of readdirSync(dir)) {
		if (SKIP.has(name)) continue;
		const path = join(dir, name);
		const rel = relative(ROOT, path).split('\\').join('/');
		if (SKIP_PATHS.includes(rel)) continue;
		if (statSync(path).isDirectory()) out.push(...walk(path));
		else if (TEXT.test(name)) out.push(path);
	}
	return out;
}

const FILES = walk(ROOT).map((path) => [relative(ROOT, path).split('\\').join('/'), readFileSync(path, 'utf8')] as const);

const PRIVATE: [string, RegExp][] = [
	['a Windows path', /\b[A-Za-z]:\\(?:Users|WWW)\b|\b[A-Za-z]:\/(?:Users|WWW)\b|\bAppData\b|\.claude\b/i],
	['a local address', /\blocalhost\b/i],
	['a local port', /\b(?:4173|5173|5174|5179|5184|5185|5186|5187|5188|5189|5190|5433|5434)\b/],
	['an email address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/],
	["a name that is not the GitHub handle", /\bIgor\b|Kryltsov|\bEleni\b/],
	['a private project name', /Ranny|OutcomePanel|[Cc]onductor|etf-integrate|etf-trial-trail|worktree|trial-trail-lab|coming-soon|svelte-stripe|backtest|managed_funds|trial_trail_plan|plan\.md|simple-version\/|simple_version_/],
	['a git hash from the private history', /\b(?:0f3c772|068150f)\b/],
	['debug mode', /debug/i]
];

describe('Nothing private is in the repository', () => {
	it('reads a real set of files', () => {
		expect(FILES.length).toBeGreaterThan(300);
	});

	it.each(PRIVATE)('no file holds %s', (_what, pattern) => {
		const hits = FILES.flatMap(([file, text]) =>
			text.split('\n').flatMap((line, i) => (pattern.test(line) ? [`${file}:${i + 1}: ${line.trim().slice(0, 120)}`] : []))
		);
		expect(hits).toEqual([]);
	});
});
