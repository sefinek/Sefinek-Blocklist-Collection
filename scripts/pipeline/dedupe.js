const { resolve } = require('node:path');
const transformFiles = require('../utils/transformFiles.js');
const dedupeList = require('./dedupeList.js');

const main = async () => {
	const [dir] = process.argv.slice(2);
	if (!dir) throw new Error('Usage: node scripts/pipeline/dedupe.js <directory>');

	await transformFiles(resolve(dir), original => {
		const { content, duplicates } = dedupeList(original);
		return { content, summary: `cleaned, ${duplicates} duplicate(s) removed` };
	});
};

main().catch(err => {
	console.error('Deduplication failed:', err);
	process.exitCode = 1;
});
