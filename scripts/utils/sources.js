const { readFileSync } = require('node:fs');
const { DOWNLOAD_SCRIPT } = require('./paths.js');

const SOURCE_RE = /"(https?:\/\/\S+)\s+(\S+\.txt)"/g;

const parseSources = script => new Map([...script.matchAll(SOURCE_RE)].map(([, url, relPath]) => [relPath, url]));

const loadSources = () => {
	const sources = parseSources(readFileSync(DOWNLOAD_SCRIPT, 'utf8'));
	if (!sources.size) throw new Error(`No sources found in ${DOWNLOAD_SCRIPT}`);
	return sources;
};

module.exports = { parseSources, loadSources };
