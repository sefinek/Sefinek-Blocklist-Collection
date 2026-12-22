const isValidDomain = require('../utils/isValidDomain.js');

const DIRECTIVE_RE = /^#\s*@\w+:/;
const IP_PREFIX_RE = /^(?:127\.0\.0\.1|0\.0\.0\.0|195\.187\.6\.3[3-5])\s+/;
const GLUED_IP_RE = /^(?:127\.0\.0\.1|0\.0\.0\.0)([a-z0-9.-]+\.[a-z]{2,})$/i;
// "example.com##.ad" hides an element on a page, reading it as a hosts comment would block the whole domain
const COSMETIC_RULE_RE = /^[^\s#]+#[@?$%]*#/;
const FORK_META_KEYS = ['title', 'description', 'license', 'homepage'];

// Reads "# Key: value", or takes a plain comment as the title when the list has none yet
const parseForkComment = (line, hasTitle) => {
	const keyValue = line.match(/^[#!]\s+(\w[^:\n]{1,40}):\s+(.+)/);
	if (keyValue) return { key: keyValue[1].trim().toLowerCase().replace(/[\s-]+/g, '_'), value: keyValue[2].trim() };
	if (hasTitle) return null;

	const text = line.replace(/^[#!]+\s*/, '').trim();
	const isTitle = text.length > 3 && text.length < 100 && !(/^(?:\d{8,}|copyright\b|https?:\/\/)/i).test(text);
	return isTitle ? { key: 'title', value: text } : null;
};

const extractDomains = rawLine => {
	if (COSMETIC_RULE_RE.test(rawLine)) return [];

	let line = rawLine.split('#')[0].trim().replace(IP_PREFIX_RE, '');
	if (line.startsWith('||') && line.endsWith('^')) line = line.slice(2, -1);
	if (line.endsWith('/')) line = line.slice(0, -1);
	line = line.replace(GLUED_IP_RE, '$1').toLowerCase().split(':')[0];

	if (!(/\s/).test(line)) return isValidDomain(line) ? [line] : [];
	return [...new Set(line.split(/\s+/))].filter(isValidDomain);
};

const normalizeList = (content, { isFork = false } = {}) => {
	const forkMeta = new Map();
	const output = [];
	let rejected = 0;

	for (const rawLine of content.split('\n')) {
		const line = rawLine.trim();
		if (!line) continue;

		if (DIRECTIVE_RE.test(line)) {
			output.push(line);
			continue;
		}

		if (line.startsWith('#') || line.startsWith('!')) {
			const meta = isFork ? parseForkComment(line, forkMeta.has('title')) : null;
			if (meta && !forkMeta.has(meta.key)) forkMeta.set(meta.key, meta.value);
			continue;
		}

		const domains = extractDomains(line);
		if (!domains.length) rejected++;
		for (const domain of domains) output.push(domain);
	}

	const directives = FORK_META_KEYS.filter(key => forkMeta.get(key)).map(key => `# @${key}: ${forkMeta.get(key)}`);
	return { content: [...directives, ...output].join('\n'), rejected };
};

module.exports = { extractDomains, normalizeList };
