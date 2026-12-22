const escapeHtml = require('../../scripts/utils/escapeHtml.js');

const SITE = 'https://blocklist.sefinek.net';

module.exports = ({ domain, matches = [], reason }) => {
	const links = matches.map(({ siteUrl }) => {
		const url = escapeHtml(`${SITE}${siteUrl}`);
		return `<li><a href="${url}">${url}</a></li>`;
	}).join('');

	const html = `<b>Domain:</b> ${escapeHtml(domain.replaceAll('.', '[.]'))}<br><b>Found in (${matches.length} ${matches.length !== 1 ? 'matches' : 'match'}):</b><ul>${links}</ul>`;
	return reason ? `${html}<b>Reason:</b><br>${escapeHtml(reason).replace(/\r?\n/g, '<br>')}` : html;
};
