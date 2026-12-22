const KEY_REGEX = /^stats:minute:(\d{4}-\d{2}-\d{2}):(\d{2}):(\d{2})$/;
const CATEGORIES = ['hosts', 'localhost', 'adguard', 'dnsmasq', 'noip', 'rpz', 'unbound'];
const RESPONSE_PREFIX = 'responses:';

const toCount = value => parseInt(value, 10) || 0;

const parseMinute = (key, data) => {
	const match = key.match(KEY_REGEX);
	if (!match) return null;

	const [, date, hour, minute] = match;
	const timestamp = new Date(`${date}T${hour}:${minute}:00.000Z`);
	if (Number.isNaN(timestamp.getTime())) return null;

	return {
		timestamp,
		date,
		time: `${hour}:${minute}`,
		total: toCount(data.total),
		blocklists: toCount(data.blocklists),
		categories: Object.fromEntries(CATEGORIES.map(name => [name, toCount(data[`categories:${name}`])])),
		responses: Object.fromEntries(
			Object.entries(data)
				.filter(([field]) => field.startsWith(RESPONSE_PREFIX))
				.map(([field, value]) => [field.slice(RESPONSE_PREFIX.length), toCount(value)])
		),
	};
};

const sumMinutes = minutes => {
	const totals = {};
	const add = (field, count) => {
		if (count) totals[field] = (totals[field] || 0) + count;
	};

	for (const { total, blocklists, categories, responses } of minutes) {
		add('total', total);
		add('blocklists', blocklists);
		for (const [name, count] of Object.entries(categories)) add(`categories.${name}`, count);
		for (const [code, count] of Object.entries(responses)) add(`responses.${code}`, count);
	}

	return totals;
};

module.exports = { parseMinute, sumMinutes };
