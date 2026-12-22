module.exports = content => {
	const lines = content.split(/\r?\n/);
	const directives = {};

	for (const line of lines) {
		if (!line.startsWith('#')) break;
		const match = line.match(/^#\s*@(\w+):\s*(.+)/);
		if (match) directives[match[1]] = match[2].trim();
	}

	return { directives, domains: lines.filter(line => line && !line.startsWith('#')) };
};
