const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeList } = require('../pipeline/normalizeList.js');
const { applyWhitelist, parseWhitelist } = require('../pipeline/whitelistList.js');
const dedupeList = require('../pipeline/dedupeList.js');
const { getCsvUrl, parseCsv } = require('../pipeline/taiwan165.js');
const { splitLines, renderList } = require('../generate/renderList.js');
const FORMATS = require('../generate/formats.js');

const DATE = new Date('2026-01-02T03:04:05Z');
const getFormat = name => FORMATS.find(format => format.name === name);
const render = (name, domains, maxBytes = 1000) =>
	renderList({ format: getFormat(name), header: '# Title', domains, date: DATE, maxBytes }).map(String);

test('normalizeList extracts domains from the supported source formats', () => {
	const source = [
		'0.0.0.0 Hosts.example.com', '127.0.0.1glued.example.com', '||adguard.example.com^',
		'port.example.com:8080', 'comment.example.com # note', 'first.example.com second.example.com', '',
	].join('\r\n');

	assert.equal(normalizeList(source).content, [
		'hosts.example.com', 'glued.example.com', 'adguard.example.com',
		'port.example.com', 'comment.example.com', 'first.example.com', 'second.example.com',
	].join('\n'));
});

test('normalizeList drops and counts invalid lines', () => {
	assert.deepEqual(normalizeList('ok.example.com\n-bad-.com\nlocalhost\n1.2.3.4'), { content: 'ok.example.com', rejected: 3 });
});

test('normalizeList never turns a cosmetic or conditional adblock rule into a domain block', () => {
	const rules = [
		'a.example.com##.ad', 'a.example.com#@#.ad', 'a.example.com#?#.ad', 'a.example.com#$#body', 'a.example.com#%#js',
		'a.example.com#@?#.ad', '@@||a.example.com^', '||a.example.com^$script',
	];

	assert.deepEqual(normalizeList(rules.join('\n')), { content: '', rejected: rules.length });
	assert.equal(normalizeList('0.0.0.0 a.example.com ## note\nb.example.com#note').content, 'a.example.com\nb.example.com');
});

test('normalizeList turns fork comments into directives', () => {
	const { content } = normalizeList('# Some list\n# Homepage: https://example.com\na.example.com', { isFork: true });
	assert.equal(content, '# @title: Some list\n# @homepage: https://example.com\na.example.com');
});

test('taiwan165 reads the current CSV URL and rejects anything outside the government domain', () => {
	const metadata = (resourceDownloadUrl, resourceFormat = 'CSV') => ({ result: { distribution: [{ resourceFormat, resourceDownloadUrl }] } });

	assert.equal(getCsvUrl(metadata('https://opdadm.moi.gov.tw/download')), 'https://opdadm.moi.gov.tw/download');
	for (const broken of [
		{}, metadata(undefined), metadata('https://opdadm.moi.gov.tw/download', 'JSON'),
		metadata('http://opdadm.moi.gov.tw/download'), metadata('https://moi.gov.tw.example.com/download'),
	]) assert.throws(() => getCsvUrl(broken), /no valid CSV URL/);
});

test('taiwan165 takes only whole domains from the domain column', () => {
	const csv = [
		'\uFEFF民國年月,網域,網站性質', '11511,Scam.example.com,a.example.com', '11511,scam.example.com,x',
		'11511,shared.example.com/page,x', '11511,?broken.example.com,x', '11511', '11511,other.example.com,x', '',
	].join('\r\n');

	assert.deepEqual(parseCsv(csv), ['scam.example.com', 'other.example.com']);
	assert.throws(() => parseCsv('民國年月,網站性質\n11511,scam.example.com'), /no "網域" column/);
});

test('dedupeList keeps the first occurrence', () => {
	assert.deepEqual(dedupeList('b.com\na.com\nb.com'), { content: 'b.com\na.com', duplicates: 1 });
});

test('applyWhitelist scopes exceptions to a file and skips global ones in paranoid lists', () => {
	const whitelist = parseWhitelist('# note\nglobal.com\nlocal.com ads/main.txt');
	const list = 'global.com\nlocal.com\nblocked.com';

	assert.equal(applyWhitelist(list, 'ads/main.txt', whitelist).content, 'blocked.com');
	assert.equal(applyWhitelist(list, 'scam/main.txt', whitelist).content, 'local.com\nblocked.com');
	assert.equal(applyWhitelist(list, 'paranoid/telemetry.txt', whitelist).content, list);
});

test('splitLines cuts only at line ends and loses nothing', () => {
	const source = Buffer.from('aaa\nbbb\ncccc\nd\n');
	const chunks = splitLines(source, 9);

	assert.deepEqual(chunks.map(String), ['aaa\nbbb\n', 'cccc\nd\n']);
	assert.deepEqual(Buffer.concat(chunks), source);
	assert.throws(() => splitLines(Buffer.from('too long\n'), 4));
});

test('renderList writes complete rules and one preamble per part', () => {
	const domains = Array.from({ length: 40 }, (_, index) => `domain-${index}.example.com`);
	const parts = render('unbound', domains, 500);
	const rules = parts.flatMap(part => part.split('\n').filter(line => line.startsWith('local-zone')));

	assert.ok(parts.length > 1);
	assert.deepEqual(rules, domains.map(domain => `local-zone: "${domain}." always_nxdomain`));
	for (const part of parts) assert.equal(part.match(/^server:$/gm).length, 1);
});

test('renderList uses the syntax of the format', () => {
	assert.match(render('adguard', ['a.com'])[0], /^! Title\n\|\|a\.com\^\n$/);
	assert.match(render('rpz', ['www.a.com', 'a.com'])[0], /2026010203 [\s\S]*; Title\na\.com CNAME \.\n\*\.a\.com CNAME \.\n$/);
});

test('renderList never widens an RPZ rule to a parent domain', () => {
	assert.match(render('rpz', ['www.com', 'www.co.uk'])[0], /; Title\nwww\.com CNAME \.\n\*\.www\.com CNAME \.\nwww\.co\.uk CNAME \.\n\*\.www\.co\.uk CNAME \.\n$/);
});
