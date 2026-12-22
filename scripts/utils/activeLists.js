const { relative } = require('node:path');
const { LISTS_DIR } = require('./paths.js');
const { loadSources } = require('./sources.js');
const getAllFiles = require('./getAllFiles.js');

module.exports = async () => {
	const ownLists = await getAllFiles(LISTS_DIR, ['.txt']);
	return new Set([
		...loadSources().keys(),
		...ownLists.map(file => relative(LISTS_DIR, file).replaceAll('\\', '/')),
	]);
};
