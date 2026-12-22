const { readFile } = require('node:fs/promises');
const { TEMPLATES_DIR, WHITELIST_FILE } = require('../utils/paths.js');
const transformFiles = require('../utils/transformFiles.js');
const { parseWhitelist, applyWhitelist } = require('./whitelistList.js');

const main = async () => {
	const whitelist = parseWhitelist(await readFile(WHITELIST_FILE, 'utf8'));
	if (!whitelist.global.size) throw new Error(`No global entries found in ${WHITELIST_FILE}`);

	await transformFiles(TEMPLATES_DIR, (original, relPath) => {
		const { content, removed } = applyWhitelist(original, relPath, whitelist);
		return { content, summary: `${removed} whitelisted domain(s) removed` };
	});
};

main().catch(err => {
	console.error('Applying the whitelist failed:', err);
	process.exitCode = 1;
});
