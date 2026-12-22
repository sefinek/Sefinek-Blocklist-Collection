const RedisClient = require('./redis.js');
const RequestStats = require('../database/models/request-stats.model.js');
const MinuteStats = require('../database/models/minute-stats.model.js');
const { parseMinute, sumMinutes } = require('../utils/parseMinuteStats.js');

const AGGREGATION_INTERVAL = 5 * 60 * 1000;
const CHUNK_SIZE = 100;
// Workers may still be incrementing the newest keys, deleting those would lose requests
const SETTLE_MS = 2 * 60 * 1000;

const scanAllKeys = async pattern => {
	const keys = new Set();
	let cursor = '0';
	do {
		const result = await RedisClient.scan(cursor, { MATCH: pattern, COUNT: 200 });
		cursor = result.cursor;
		for (const key of result.keys) keys.add(key);
	} while (cursor !== '0');
	return [...keys];
};

const fetchChunk = async keys => {
	const pipeline = RedisClient.multi();
	for (const key of keys) pipeline.hGetAll(key);
	const results = await pipeline.exec();

	return keys
		.map((key, index) => ({ key, minute: parseMinute(key, results[index]) }))
		.filter(({ minute }) => minute && Date.now() - minute.timestamp.getTime() >= SETTLE_MS);
};

const aggregateChunk = async keys => {
	const entries = await fetchChunk(keys);
	if (!entries.length) return {};

	// $set keeps this step repeatable: when a later one fails, the keys stay in Redis for the next run
	await MinuteStats.bulkWrite(entries.map(({ minute }) => ({
		updateOne: {
			filter: { date: minute.date, time: minute.time },
			update: { $set: minute },
			upsert: true,
		},
	})));

	const totals = sumMinutes(entries.map(({ minute }) => minute));
	if (Object.keys(totals).length) {
		await RequestStats.findOneAndUpdate({}, { $inc: totals, $set: { updatedAt: new Date() } }, { upsert: true });
	}

	await RedisClient.del(entries.map(({ key }) => key));
	return { minutes: entries.length, requests: totals.total, blocklists: totals.blocklists };
};

const aggregateRedisToMongo = async () => {
	try {
		const keys = await scanAllKeys('stats:minute:*');
		const sum = { minutes: 0, requests: 0, blocklists: 0 };

		for (let i = 0; i < keys.length; i += CHUNK_SIZE) {
			const result = await aggregateChunk(keys.slice(i, i + CHUNK_SIZE));
			for (const field of Object.keys(sum)) sum[field] += result[field] ?? 0;
		}

		if (sum.minutes) console.log(`Aggregation completed: ${sum.minutes} minutes, +${sum.requests} requests, +${sum.blocklists} blocklists`);
	} catch (err) {
		console.error('Stats aggregation failed, unsaved minutes stay in Redis:', err.message);
	}
};

const startAggregationJob = () => {
	if (RedisClient.isReady) void aggregateRedisToMongo();
	else RedisClient.once('ready', aggregateRedisToMongo);
	setInterval(aggregateRedisToMongo, AGGREGATION_INTERVAL);
};

module.exports = { startAggregationJob, aggregateRedisToMongo };
