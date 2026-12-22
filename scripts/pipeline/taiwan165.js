const { readFileSync } = require('node:fs');
const isValidDomain = require('../utils/isValidDomain.js');

const DOMAIN_COLUMN = '網域';

const getCsvUrl = metadata => {
	const resource = metadata?.result?.distribution?.find(({ resourceFormat }) => resourceFormat === 'CSV');
	const url = URL.parse(resource?.resourceDownloadUrl);
	if (url?.protocol !== 'https:' || !url.hostname.endsWith('.gov.tw')) throw new Error('The dataset metadata has no valid CSV URL');
	return url.href;
};

// Entries with a path are skipped, the list reports only that page and not the whole domain
const parseCsv = csv => {
	const [header, ...rows] = csv.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.split(','));
	const column = header.indexOf(DOMAIN_COLUMN);
	if (column === -1) throw new Error(`The CSV has no "${DOMAIN_COLUMN}" column`);

	return [...new Set(rows.map(row => (row[column] ?? '').trim().toLowerCase()).filter(isValidDomain))];
};

if (require.main === module) {
	const [command, file] = process.argv.slice(2);
	try {
		const content = readFileSync(file, 'utf8');
		if (command === 'url') console.log(getCsvUrl(JSON.parse(content)));
		else if (command === 'domains') console.log(parseCsv(content).join('\n'));
		else throw new Error(`Unknown command: ${command}`);
	} catch (err) {
		console.error(err.message);
		process.exitCode = 1;
	}
}

module.exports = { getCsvUrl, parseCsv };
