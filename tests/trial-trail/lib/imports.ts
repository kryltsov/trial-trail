import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/**
 * What a file loads, followed file by file: for the tests that say a page's words need no engine
 * (`page-text-needs-no-engine.test.ts`, `page-text-entry-needs-no-engine.test.ts`).
 *
 * It reads `import ... from`, a bare `import '...'`, and `export ... from` (a re-export loads its
 * file too, and an entry is nothing but re-exports). Type-only lines load nothing and are left
 * out. A relative path is followed into its file; any other name is a package, and is listed.
 */
export interface Reached {
	/** Every file reached, the first included, as absolute paths. */
	files: Set<string>;
	/** Every package named on the way, such as "svelte". */
	packages: Set<string>;
}

const LOADS = [
	/^\s*import\s+(?!type\b)[^;]*?from\s+'([^']+)'/gm,
	/^\s*import\s+'([^']+)'/gm,
	/^\s*export\s+(?!type\b)(?:\*|\{[^}]*\})[^;]*?from\s+'([^']+)'/gm
];

export function reached(file: string, found: Reached = { files: new Set(), packages: new Set() }): Reached {
	if (found.files.has(file)) return found;
	found.files.add(file);
	const source = readFileSync(file, 'utf8');
	for (const pattern of LOADS) {
		for (const match of source.matchAll(pattern)) {
			const name = match[1];
			if (!name.startsWith('.')) {
				found.packages.add(name);
				continue;
			}
			const target = resolve(dirname(file), name).replace(/\.js$/, '.ts');
			if (existsSync(target)) reached(target, found);
		}
	}
	return found;
}
