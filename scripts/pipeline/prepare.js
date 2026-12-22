const { cp } = require('node:fs/promises');
const { LISTS_DIR, TEMPLATES_DIR } = require('../utils/paths.js');
const transformFiles = require('../utils/transformFiles.js');
const { normalizeList } = require('./normalizeList.js');

const main = async () => {
	await cp(LISTS_DIR, TEMPLATES_DIR, { recursive: true });

	await transformFiles(TEMPLATES_DIR, (original, relPath) => {
		const { content, rejected } = normalizeList(original, { isFork: relPath.endsWith('.fork.txt') });
		return { content, summary: `normalized, ${rejected} invalid line(s) removed` };
	});
};

main().catch(err => {
	console.error('Preparing templates failed:', err);
	process.exitCode = 1;
});
