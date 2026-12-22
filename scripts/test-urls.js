process.loadEnvFile();
const { existsSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const axios = require('../www/services/axios.js');
const withRetry = require('./utils/withRetry.js');
const { ROOT_DIR, GENERATED_DIR } = require('./utils/paths.js');

const ORIGIN = 'https://blocklist.sefinek.net';
const DOCS_DIR = join(ROOT_DIR, 'docs', 'lists', 'md');
const DOCS = ['127.0.0.1.md', 'AdGuard.md', 'dnsmasq.md', 'noip.md', 'Pi-hole.md', 'RPZ.md', 'Unbound.md'];
const DEPRECATED_ROUTES = join(ROOT_DIR, 'www', 'routes', 'Blocklists', 'Deprecated.js');
const URL_RE = /https:\/\/blocklist\.sefinek\.net\/generated\/v1\/(?:0\.0\.0\.0|127\.0\.0\.1|adguard|dnsmasq|noip|rpz|unbound)\/((?:[\w-]+\/)+[\w\\.-]+\.\w+)/gi;
const RETRY = { maxRetries: 4, baseMs: 2000 };
const MAX_FAILED_LINKS = 4;

const { NODE_ENV, DOMAIN, PORT } = process.env;
const targetOrigin = NODE_ENV === 'production' ? ORIGIN : `${DOMAIN}${PORT ? `:${PORT}` : ''}`;

const toNoipPath = path => join(GENERATED_DIR, 'noip', path.replace(/\.conf$/, '.txt'));

const report = (title, checked, problems) => {
	console.log(`${title}: ${checked} checked, ${problems.length} problem(s)`);
	for (const problem of problems) console.error(`  - ${problem}`);
	return problems.length;
};

const checkDocs = async () => {
	const urls = new Set();
	const paths = new Set();
	const duplicates = [];

	for (const doc of DOCS) {
		const seen = new Set();
		for (const [url, path] of (await readFile(join(DOCS_DIR, doc), 'utf8')).matchAll(URL_RE)) {
			if (seen.has(url)) duplicates.push(`${doc}: ${url}`);
			seen.add(url);
			urls.add(url);
			paths.add(path);
		}
	}

	if (!urls.size) throw new Error(`No list URLs found in ${DOCS_DIR}`);
	const missing = [...paths].filter(path => !existsSync(toNoipPath(path)));
	const problems = report('Duplicate URLs in docs', urls.size, duplicates) + report('Lists from docs on disk', paths.size, missing);
	return { urls, problems };
};

const checkDeprecatedRoutes = async () => {
	const content = await readFile(DEPRECATED_ROUTES, 'utf8');
	const paths = [...new Set([...content.matchAll(/file: '([^']+)'/g)].map(([, path]) => path))];
	return report('Lists from deprecated routes on disk', paths.length, paths.filter(path => !existsSync(toNoipPath(path))));
};

const checkUrls = async urls => {
	const failed = [];
	let checked = 0;

	for (const url of urls) {
		const target = url.replace(ORIGIN, targetOrigin);
		checked++;
		try {
			await withRetry(() => axios.head(target), RETRY);
		} catch (err) {
			failed.push(`${target}: ${err.response?.status || err.code || err.message}`);
			if (failed.length < MAX_FAILED_LINKS) continue;
			console.error('Too many failed URLs, skipping the rest');
			break;
		}
	}

	return report('URLs', checked, failed);
};

const main = async () => {
	const { urls, problems } = await checkDocs();
	const total = problems + await checkDeprecatedRoutes() + await checkUrls(urls);
	if (total) process.exitCode = 1;
};

main().catch(err => {
	console.error('Testing URLs failed:', err);
	process.exitCode = 1;
});
