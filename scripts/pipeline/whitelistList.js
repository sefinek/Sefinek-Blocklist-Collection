const parseWhitelist = content => {
	const global = new Set();
	const byFile = new Map();

	for (const rawLine of content.split('\n')) {
		const line = rawLine.trim();
		if (!line || line.startsWith('#')) continue;

		const [domain, file] = line.split(/\s+/);
		if (!file) {
			global.add(domain);
			continue;
		}

		const relPath = file.replaceAll('\\', '/');
		if (!byFile.has(relPath)) byFile.set(relPath, new Set());
		byFile.get(relPath).add(domain);
	}

	return { global, byFile };
};

const applyWhitelist = (content, relPath, { global, byFile }) => {
	const allowed = [byFile.get(relPath), relPath.startsWith('paranoid/') ? null : global].filter(Boolean);
	let removed = 0;

	const output = content.split('\n').filter(rawLine => {
		const domain = rawLine.split('#')[0].trim();
		if (!domain || !allowed.some(domains => domains.has(domain))) return true;
		removed++;
		return false;
	});

	return { content: output.join('\n'), removed };
};

module.exports = { parseWhitelist, applyWhitelist };
