const { readdir } = require('node:fs/promises');
const { extname, resolve } = require('node:path');

module.exports = async (dir, extensions = ['.txt']) => {
	const entries = await readdir(dir, { recursive: true, withFileTypes: true });
	return entries
		.filter(entry => entry.isFile() && extensions.includes(extname(entry.name)))
		.map(entry => resolve(entry.parentPath, entry.name));
};
