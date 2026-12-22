module.exports = async (items, limit, fn) => {
	const queue = items.values();
	const worker = async () => {
		for (const item of queue) await fn(item);
	};

	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
};
