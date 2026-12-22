const path = require('node:path');
const withCache = require('../utils/withCache.js');
const fileHasLine = require('../utils/fileHasLine.js');
const getAllFiles = require('../../scripts/utils/getAllFiles.js');
const mapLimit = require('../../scripts/utils/mapLimit.js');

const NOIP_DIR = path.resolve(__dirname, '../../blocklists/generated/noip');
const SCAN_CONCURRENCY = 4;
const DOMAIN_CACHE_TTL = process.env.NODE_ENV === 'development' ? 60 : 2 * 60 * 60;
const GITHUB_BASE = 'https://github.com/sefinek/Sefinek-Blocklist-Collection/blob/blocklists/generated/noip';

const parsePath = filePath => {
	const parts = path.relative(NOIP_DIR, filePath).split(path.sep);
	const urlPath = parts.join('/');
	return {
		category: parts[0] ?? null,
		source: parts[1] ?? null,
		file: parts[2] ?? null,
		githubUrl: `${GITHUB_BASE}/${urlPath}`,
		siteUrl: `/generated/v1/noip/${urlPath}`,
	};
};

exports.searchDomain = domain => withCache(`blocklist:check:${domain}`, DOMAIN_CACHE_TTL, async () => {
	const files = (await getAllFiles(NOIP_DIR, ['.txt'])).sort();
	const found = new Set();
	await mapLimit(files, SCAN_CONCURRENCY, async file => {
		if (await fileHasLine(file, domain)) found.add(file);
	});

	const matches = files.filter(file => found.has(file)).map(parsePath);
	return { found: matches.length > 0, matches };
});
