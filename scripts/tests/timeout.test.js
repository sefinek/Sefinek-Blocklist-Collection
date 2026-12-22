const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { setTimeout: sleep } = require('node:timers/promises');
const express = require('express');
const timeout = require('../../www/middleware/timeout.js');

const socketPath = process.platform === 'win32' ? `\\\\.\\pipe\\timeout-test-${process.pid}` : join(tmpdir(), `timeout-test-${process.pid}.sock`);
const errors = [];
const signals = new Map();
let server;

const request = (path, { method = 'GET', chunks = [] } = {}) => new Promise((resolve, reject) => {
	const req = http.request({ socketPath, path, method }, async res => {
		const body = await res.setEncoding('utf8').toArray();
		resolve({ status: res.statusCode, body: body.join(''), connection: res.headers.connection });
	});
	req.on('error', reject);
	(async () => {
		for (const chunk of chunks) {
			req.write(chunk);
			await sleep(60);
		}
		req.end();
	})();
});

test.before(async () => {
	const app = express();
	app.use(timeout({ ms: 150, onTimeout: (req, res) => res.status(503).json({ timeout: true }) }));
	app.get('/fast', (req, res) => res.json({ ok: true }));
	app.get('/late-json', async (req, res) => {
		await sleep(300);
		res.status(200).set('X-Late', '1').json({ late: true });
	});
	app.get('/late-file', async (req, res) => {
		await sleep(300);
		res.sendFile(__filename);
	});
	app.get('/longer', timeout({ ms: 1000 }), async (req, res) => {
		await sleep(300);
		res.json({ ok: true });
	});
	app.get('/own-handler', timeout({ ms: 50, onTimeout: (req, res) => res.status(504).end() }), () => sleep(300));
	app.get('/signal/:id', (req, res) => {
		signals.set(req.params.id, req.signal);
		if (req.params.id === 'finished') res.end();
	});
	app.post('/upload', express.text({ type: () => true }), (req, res) => res.send(req.body));
	app.use((err, _req, _res, _next) => errors.push(err));

	server = http.createServer(app);
	await new Promise(resolve => server.listen(socketPath, resolve));
});

test.after(() => server.close());

test('a fast response is untouched', async () => {
	assert.deepEqual(await request('/fast'), { status: 200, body: '{"ok":true}', connection: 'keep-alive' });
});

test('a slow handler gets one 503 and its late response is ignored', async () => {
	const expected = { status: 503, body: '{"timeout":true}', connection: 'close' };
	assert.deepEqual(await Promise.all([request('/late-json'), request('/late-file')]), [expected, expected]);
	await sleep(300);
	assert.deepEqual(errors, []);
});

test('a route can extend the global limit', async () => {
	assert.equal((await request('/longer')).status, 200);
});

test('a route can replace the global handler', async () => {
	assert.equal((await request('/own-handler')).status, 504);
});

test('req.signal aborts on the timeout and on a disconnect, not on a finished response', async () => {
	await Promise.all([request('/signal/finished'), request('/signal/timeout')]);
	const req = http.get({ socketPath, path: '/signal/disconnect' }).on('error', () => null);
	await sleep(50);
	req.destroy();
	await sleep(50);

	assert.equal(signals.get('finished').aborted, false);
	assert.equal(signals.get('timeout').reason.message, 'Request timed out');
	assert.equal(signals.get('disconnect').reason.message, 'Client disconnected');
});

test('an upload longer than the limit is not cut off while data flows', async () => {
	const { status, body } = await request('/upload', { method: 'POST', chunks: Array(6).fill('x') });
	assert.deepEqual({ status, body }, { status: 200, body: 'xxxxxx' });
});
