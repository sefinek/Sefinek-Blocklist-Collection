const { readdir, readFile, writeFile } = require('node:fs/promises');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const getAllFiles = require('../utils/getAllFiles.js');

const ROOT = join(__dirname, '..', '..');
const GENERATED_DIR = join(ROOT, 'blocklists', 'generated');
const COMMENT_CHARS = { adguard: '!', rpz: ';' };
const MARKER = 'DEPRECATED: This list is no longer supported.';

const buildNotice = comment => [
	MARKER,
	'It will no longer receive updates. Please remove it from your DNS filter.',
	'Generate an up-to-date blocklist collection: https://sefinek.net/tools/blocklist-generator',
].map(line => `${comment} ${line}`).join('\n') + '\n\n';

// A published file is deprecated when nothing feeds it anymore: neither download.sh nor lists/
const loadActive = async () => {
	const script = readFileSync(join(ROOT, 'bash', 'download.sh'), 'utf8');
	const external = [...script.matchAll(/"https?:\/\/\S+\s+(\S+\.txt)"/g)].map(m => m[1]);
	if (!external.length) throw new Error('No sources found in bash/download.sh');

	const listsDir = join(ROOT, 'lists');
	const own = (await getAllFiles(listsDir, ['.txt'])).map(file => file.slice(listsDir.length + 1).replace(/\\/g, '/'));
	return new Set([...external, ...own]);
};

(async () => {
	const active = await loadActive();
	let marked = 0;

	for (const entry of await readdir(GENERATED_DIR, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue;

		const formatDir = join(GENERATED_DIR, entry.name);
		for (const file of await getAllFiles(formatDir, ['.txt', '.conf'])) {
			const relativePath = file.slice(formatDir.length + 1).replace(/\\/g, '/');
			const source = relativePath.replace(/\.conf$/, '.txt');
			// Oversized lists are split into name_2.txt, name_3.txt, ...
			if (active.has(source) || active.has(source.replace(/_\d+\.txt$/, '.txt'))) continue;

			const content = await readFile(file, 'utf8');
			if (content.includes(MARKER)) continue;

			await writeFile(file, buildNotice(COMMENT_CHARS[entry.name] || '#') + content);
			marked++;
		}
	}

	console.log(`Marked ${marked} files as deprecated`);
})().catch(err => {
	console.error('Fatal:', err.message);
	process.exitCode = 1;
});
