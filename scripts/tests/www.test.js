const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { mkdtemp, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { PassThrough } = require('node:stream');
const fileHasLine = require('../../www/utils/fileHasLine.js');
const renderReportedDomain = require('../../www/utils/renderReportedDomain.js');
const { parseMinute, sumMinutes } = require('../../www/utils/parseMinuteStats.js');
const websocket = require('../../www/websocket.js');

test('fileHasLine matches whole lines only, for every chunk size', async t => {
	const dir = await mkdtemp(join(tmpdir(), 'blocklist-'));
	t.after(() => rm(dir, { recursive: true }));

	for (const eol of ['\n', '\r\n']) {
		const file = join(dir, `list-${eol.length}.txt`);
		await writeFile(file, ['# Title', 'sub.a.com', 'a.com.pl', 'a.com', 'b.com', 'last.com'].join(eol));

		for (const chunkBytes of [1, 2, 3, 7, 16, 1024]) {
			for (const line of ['sub.a.com', 'a.com', 'last.com']) assert.equal(await fileHasLine(file, line, chunkBytes), true, `${line} ${chunkBytes}`);
			for (const line of ['com.pl', 'a.co', 'ast.com', 'c.com']) assert.equal(await fileHasLine(file, line, chunkBytes), false, `${line} ${chunkBytes}`);
		}
	}
});

test('renderReportedDomain escapes the reason and omits it when not given', () => {
	const report = { domain: 'a.com', matches: [{ siteUrl: '/generated/v1/noip/x.txt' }] };
	const html = renderReportedDomain({ ...report, reason: '<img src=x>\n"quoted"' });

	assert.ok(html.endsWith('&lt;img src=x&gt;<br>&quot;quoted&quot;'));
	assert.ok(!renderReportedDomain(report).includes('Reason'));
});

test('minute stats ignore unknown categories and invalid keys', () => {
	const data = { total: '5', blocklists: '2', 'categories:rpz': '2', 'categories:x.y': '9', 'responses:200': '4', 'responses:404': '1' };
	const minute = parseMinute('stats:minute:2026-01-02:03:04', data);

	assert.equal(minute.timestamp.toISOString(), '2026-01-02T03:04:00.000Z');
	assert.deepEqual(sumMinutes([minute, minute]), { total: 10, blocklists: 4, 'categories.rpz': 4, 'responses.200': 8, 'responses.404': 2 });
	assert.equal(parseMinute('stats:minute:2026-99-99:03:04', data), null);
	assert.equal(parseMinute('stats:minute:broken', data), null);
});

test('a malformed upgrade request is rejected without throwing', async t => {
	const server = new EventEmitter();
	websocket.attach(server, { allowedOrigin: 'https://example.com' });
	t.after(() => websocket.close());

	const request = async (url, origin) => {
		const socket = new PassThrough();
		const chunks = [];
		socket.on('data', chunk => chunks.push(chunk));
		server.emit('upgrade', { url, headers: { origin, host: 'example.com' } }, socket, Buffer.alloc(0));
		await new Promise(resolve => socket.once('close', resolve));
		return Buffer.concat(chunks).toString().split('\r\n')[0];
	};

	assert.equal(await request('//', 'https://example.com'), 'HTTP/1.1 404 Not Found');
	assert.equal(await request('/ws?x=1', 'https://evil.example'), 'HTTP/1.1 403 Forbidden');
});
