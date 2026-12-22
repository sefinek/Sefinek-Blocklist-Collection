const { readFile, writeFile } = require('node:fs/promises');
const { relative } = require('node:path');
const getAllFiles = require('./getAllFiles.js');
const mapLimit = require('./mapLimit.js');

const CONCURRENCY = 8;

module.exports = async (dir, transform) => {
	const files = await getAllFiles(dir, ['.txt']);
	if (!files.length) throw new Error(`No .txt files found in ${dir}`);

	await mapLimit(files, CONCURRENCY, async file => {
		const relPath = relative(dir, file).replaceAll('\\', '/');
		const original = await readFile(file, 'utf8');
		const { content, summary } = transform(original, relPath);
		if (content === original) return;

		await writeFile(file, content);
		if (summary) console.log(`${relPath}: ${summary}`);
	});
};
