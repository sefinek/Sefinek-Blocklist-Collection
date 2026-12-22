const { execFileSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const { BLOCKLISTS_DIR, GENERATED_DIR } = require('./paths.js');
const getAllFiles = require('./getAllFiles.js');

const git = (args, input) => execFileSync('git', ['-C', BLOCKLISTS_DIR, ...args], { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });

// CI checks out only templates/ and cache/, the generated files exist there just as index entries tagged "S"
const listSparseOutputs = () => git(['ls-files', '-t', '-z', 'generated'])
	.split('\0')
	.filter(entry => entry.startsWith('S '))
	.map(entry => join(BLOCKLISTS_DIR, entry.slice(2)));

const listOutputs = async () => {
	const onDisk = existsSync(GENERATED_DIR) ? await getAllFiles(GENERATED_DIR, ['.txt', '.conf']) : [];
	return new Set([...onDisk, ...listSparseOutputs()]);
};

const restoreMissing = files => {
	const missing = files.filter(file => !existsSync(file));
	if (!missing.length) return;

	const pathspecs = missing.map(file => file.slice(BLOCKLISTS_DIR.length + 1).replaceAll('\\', '/')).join('\0');
	git(['restore', '--ignore-skip-worktree-bits', '--pathspec-from-file=-', '--pathspec-file-nul'], pathspecs);
};

module.exports = { listOutputs, restoreMissing };
