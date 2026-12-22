const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');
const createTimeout = require('../../www/middleware/timeout.js');

const createResponse = () => {
	const res = Object.assign(new EventEmitter(), { headersSent: false, writableFinished: false, body: [] });
	res.end = body => {
		if (res.headersSent) throw new Error('Headers already sent');
		res.headersSent = true;
		res.writableFinished = true;
		res.body.push(body);
		res.emit('close');
	};
	res.json = body => res.end(body);
	return res;
};

test('timeout answers once, aborts the request and ignores the late response', async () => {
	const req = {};
	const res = createResponse();
	createTimeout({ ms: 10, onTimeout: r => r.json('timeout') })(req, res, test.mock.fn());
	await sleep(40);
	res.json('late');

	assert.deepEqual(res.body, ['timeout']);
	assert.equal(req.signal.aborted, true);
});

test('timeout leaves a finished response alone', async () => {
	const req = {};
	const res = createResponse();
	createTimeout({ ms: 10, onTimeout: r => r.json('timeout') })(req, res, test.mock.fn());
	res.json('ok');
	await sleep(40);

	assert.deepEqual(res.body, ['ok']);
	assert.equal(req.signal.aborted, false);
});
