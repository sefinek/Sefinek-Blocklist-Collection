const METADATA = require('../config/metadata.js');
const generateHeader = require('../utils/generateHeader.js');

module.exports = (relPath, count, directives, sources) => {
	const meta = METADATA[relPath] || {};
	const homepage = directives.homepage || meta.homepage || null;
	const sourceUrl = sources.get(relPath) || null;
	const unknownSource = relPath.endsWith('.fork.txt') ? 'Unknown source (external list)' : null;

	return generateHeader(
		meta.title || directives.title,
		meta.description || directives.description,
		count,
		{
			modifiedBy: directives.modifiedBy || meta.modifiedBy,
			source: sourceUrl || homepage || unknownSource,
			homepage: sourceUrl ? homepage : null,
			license: directives.license || meta.license,
		}
	);
};
