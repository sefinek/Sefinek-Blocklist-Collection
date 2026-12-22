const formatEach = toLine => domains => domains.map(toLine);

// Never shorten "www.name" to "name" when only the former is listed, "www.com" would block the whole .com TLD
const toRpzLines = domains => {
	const names = new Set(domains);
	return [...names]
		.filter(name => !name.startsWith('www.') || !names.has(name.slice('www.'.length)))
		.flatMap(name => [`${name} CNAME .`, `*.${name} CNAME .`]);
};

const toRpzPreamble = serial => `$TTL 300\n@ SOA localhost. root.localhost. ${serial} 43200 3600 259200 300\n  NS  localhost.\n`;

module.exports = [
	{ name: 'noip', release: 'No IP (only domains)', toLines: domains => domains },
	{ name: '0.0.0.0', release: '0.0.0.0 before each domain', toLines: formatEach(domain => `0.0.0.0 ${domain}`) },
	{ name: '127.0.0.1', release: '127.0.0.1 before each domain', toLines: formatEach(domain => `127.0.0.1 ${domain}`) },
	{ name: 'adguard', release: 'AdGuard [adguard.com]', comment: '!', toLines: formatEach(domain => `||${domain}^`) },
	{ name: 'dnsmasq', release: 'Dnsmasq', toLines: formatEach(domain => `server=/${domain}/`) },
	{ name: 'rpz', release: 'RPZ', comment: ';', toPreamble: toRpzPreamble, toLines: toRpzLines },
	{ name: 'unbound', release: 'Unbound', ext: '.conf', toPreamble: () => 'server:\n', toLines: formatEach(domain => `local-zone: "${domain}." always_nxdomain`) },
].map(format => ({ comment: '#', ext: '.txt', toPreamble: () => '', ...format }));
