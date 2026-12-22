module.exports = content => {
	const seen = new Set();
	const output = [];
	let duplicates = 0;

	for (const rawLine of content.split('\n')) {
		const line = rawLine.trim();
		if (!line || line.startsWith('# [')) continue;

		if (!line.startsWith('#') && !line.startsWith('!')) {
			if (seen.has(line)) {
				duplicates++;
				continue;
			}
			seen.add(line);
		}

		output.push(line);
	}

	return { content: output.join('\n'), duplicates };
};
