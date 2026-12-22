const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const { dirname, join, relative } = require('node:path');
const { TEMPLATES_DIR, GENERATED_DIR, CACHE_DIR } = require('../utils/paths.js');
const { loadSources } = require('../utils/sources.js');
const { listOutputs } = require('../utils/outputs.js');
const loadActiveLists = require('../utils/activeLists.js');
const getAllFiles = require('../utils/getAllFiles.js');
const mapLimit = require('../utils/mapLimit.js');
const buildHeader = require('./buildHeader.js');
const parseTemplate = require('./parseTemplate.js');
const { renderList, renderRetiredPart } = require('./renderList.js');
const FORMATS = require('./formats.js');

const CONCURRENCY = 4;
// GitHub rejects files over 104857600 bytes, the rest is left for the notices added to a part
const MAX_PART_BYTES = 104856000;

const sha512 = data => createHash('sha512').update(data).digest('hex');

// Line endings differ between a Windows checkout and CI, the hash must not
const CODE_HASH = sha512(
	['formats.js', 'parseTemplate.js', 'renderList.js']
		.map(file => readFileSync(join(__dirname, file), 'utf8').replaceAll('\r\n', '\n'))
		.join('\n')
).slice(0, 16);

const readCachedHash = async file => {
	try {
		return await readFile(file, 'utf8');
	} catch (err) {
		if (err.code === 'ENOENT') return null;
		throw err;
	}
};

const generateFormat = async ({ format, list, templates, outputs, hash, header, domains, date }) => {
	const cacheFile = join(CACHE_DIR, format.name, `${list}.sha512`);
	const outputBase = join(GENERATED_DIR, format.name, list);
	const toPartPath = number => `${outputBase}${number > 1 ? `_${number}` : ''}${format.ext}`;
	if (outputs.has(toPartPath(1)) && await readCachedHash(cacheFile) === hash) return false;

	await mkdir(dirname(outputBase), { recursive: true });
	const parts = renderList({ format, header, domains, date, maxBytes: MAX_PART_BYTES });
	for (const [index, part] of parts.entries()) await writeFile(toPartPath(index + 1), part);

	for (let number = parts.length + 1; outputs.has(toPartPath(number)) && !templates.has(`${list}_${number}.txt`); number++) {
		await writeFile(toPartPath(number), renderRetiredPart({ format, date }));
	}

	// Written last, so a list that failed to generate is retried on the next run
	await mkdir(dirname(cacheFile), { recursive: true });
	await writeFile(cacheFile, hash);
	return true;
};

const main = async () => {
	const sources = loadSources();
	const templates = new Set((await getAllFiles(TEMPLATES_DIR, ['.txt'])).map(file => relative(TEMPLATES_DIR, file).replaceAll('\\', '/')));
	if (!templates.size) throw new Error(`No templates found in ${TEMPLATES_DIR}`);

	const active = await loadActiveLists();
	const activeTemplates = [...templates].filter(relPath => active.has(relPath));
	const outputs = await listOutputs();
	const date = new Date();
	let generated = 0;

	await mapLimit(activeTemplates, CONCURRENCY, async relPath => {
		const content = await readFile(join(TEMPLATES_DIR, relPath), 'utf8');
		const { directives, domains } = parseTemplate(content);
		const header = buildHeader(relPath, domains.length, directives, sources);
		const hash = `${CODE_HASH}:${sha512(`${header}\n${content}`)}`;
		const list = relPath.slice(0, -'.txt'.length);

		for (const format of FORMATS) {
			if (!await generateFormat({ format, list, templates, outputs, hash, header, domains, date })) continue;
			generated++;
			console.log(`${format.name}: ${relPath}`);
		}
	});

	console.log(`Generated ${generated} of ${activeTemplates.length * FORMATS.length} lists, the rest is up to date`);
};

main().catch(err => {
	console.error('Generating lists failed:', err);
	process.exitCode = 1;
});
