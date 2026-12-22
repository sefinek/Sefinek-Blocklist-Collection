const { existsSync } = require('node:fs');
const { readFile, rm, writeFile } = require('node:fs/promises');
const { join, relative } = require('node:path');
const { CACHE_DIR, GENERATED_DIR } = require('../utils/paths.js');
const { listOutputs, restoreMissing } = require('../utils/outputs.js');
const loadActiveLists = require('../utils/activeLists.js');
const mapLimit = require('../utils/mapLimit.js');
const FORMATS = require('../generate/formats.js');

const CONCURRENCY = 8;
const MARKER = 'DEPRECATED: This list is no longer supported.';
const NOTICE = [
	MARKER,
	'It will no longer receive updates. Please remove it from your DNS filter.',
	'Generate an up-to-date blocklist collection: https://sefinek.net/tools/blocklist-generator',
];

const main = async () => {
	const active = await loadActiveLists();
	const outputs = await listOutputs();
	const retired = [];

	for (const { name, ext, comment } of FORMATS) {
		const formatDir = join(GENERATED_DIR, name);
		const notice = `${NOTICE.map(line => `${comment} ${line}`).join('\n')}\n\n`;

		for (const file of outputs) {
			const relPath = relative(formatDir, file).replaceAll('\\', '/');
			if (relPath.startsWith('../') || !relPath.endsWith(ext)) continue;

			// Oversized lists are split into name_2, name_3, ...
			const list = relPath.slice(0, -ext.length);
			const baseList = list.replace(/_\d+$/, '');
			if (active.has(`${list}.txt`) || active.has(`${baseList}.txt`)) continue;

			const cacheFiles = [...new Set([list, baseList])].map(id => join(CACHE_DIR, name, `${id}.sha512`));
			retired.push({ file, notice, cacheFiles });
		}
	}

	// A cached hash means the list has not been marked yet, other sparse files need no download
	const pending = retired.filter(({ file, cacheFiles }) => existsSync(file) || cacheFiles.some(existsSync));
	restoreMissing(pending.map(({ file }) => file));

	let marked = 0;
	await mapLimit(pending, CONCURRENCY, async ({ file, notice }) => {
		const content = await readFile(file, 'utf8');
		if (content.includes(MARKER)) return;

		await writeFile(file, notice + content);
		marked++;
	});

	// Without the hash a list that becomes active again is regenerated, which drops the notice
	const staleHashes = new Set(pending.flatMap(({ cacheFiles }) => cacheFiles));
	await mapLimit([...staleHashes], CONCURRENCY, file => rm(file, { force: true }));

	console.log(`Marked ${marked} file(s) as deprecated`);
};

main().catch(err => {
	console.error('Marking deprecated lists failed:', err);
	process.exitCode = 1;
});
