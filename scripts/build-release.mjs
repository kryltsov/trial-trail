// Builds the offline file for a release (RELEASING.md, step 2).
//
//     npm run build:release
//
// The release's version and date come from package.json ("version" and "releaseDate"), never from
// the clock, so the same tag always gives the same file. The file's "This copy:" line then reads,
// for example, "This copy: release v1.0.0, dated 29 November 2026." A plain `npm run build:offline`
// names no release and says it is a development build.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(pkg.releaseDate ?? '');
if (!match) throw new Error('package.json needs "releaseDate" as YYYY-MM-DD.');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const date = `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
const release = `release v${pkg.version}, dated ${date}`;

execFileSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', 'vite.offline.config.ts'], {
	cwd: root,
	stdio: 'inherit',
	env: { ...process.env, TT_RELEASE: release, NODE_ENV: 'production' }
});

mkdirSync(join(root, 'release'), { recursive: true });
const out = join(root, 'release', `mortgage-vs-super-v${pkg.version}.html`);
copyFileSync(join(root, 'build-offline', 'mortgage-vs-super.html'), out);
const bytes = readFileSync(out);
console.log(`\n${out}`);
console.log(`This copy: ${release}.`);
console.log(`${bytes.length} bytes`);
console.log(`SHA-256 ${createHash('sha256').update(bytes).digest('hex')}`);
