const { readFile } = require('node:fs/promises');
const { relative, resolve } = require('node:path');
const { LISTS_DIR } = require('./utils/paths.js');
const getAllFiles = require('./utils/getAllFiles.js');
const isValidDomain = require('./utils/isValidDomain.js');
const mapLimit = require('./utils/mapLimit.js');

const CONCURRENCY = 8;

const findProblem = rawLine => {
	const domain = rawLine.split('#')[0].trim();
	if (!domain) return null;
	if (domain.startsWith('Version')) return 'must not contain a version or date';
	if ((/\s/u).test(domain)) return `"${domain}" contains whitespace`;
	if (domain !== domain.toLowerCase()) return `"${domain}" must be all lowercase`;
	if (!isValidDomain(domain)) return `"${domain}" is not a valid domain`;
	return null;
};

const main = async () => {
	const dir = resolve(process.argv[2] || LISTS_DIR);
	const files = await getAllFiles(dir, ['.txt']);
	if (!files.length) throw new Error(`No .txt files found in ${dir}`);

	let problems = 0;
	await mapLimit(files, CONCURRENCY, async file => {
		const lines = (await readFile(file, 'utf8')).split('\n');
		for (const [index, line] of lines.entries()) {
			const problem = findProblem(line);
			if (!problem) continue;
			problems++;
			console.error(`${relative(dir, file)}:${index + 1}: ${problem}`);
		}
	});

	console.log(problems ? `Linting failed: ${problems} problem(s)` : `Linting passed: ${files.length} file(s)`);
	if (problems) process.exitCode = 1;
};

main().catch(err => {
	console.error('Linting failed:', err);
	process.exitCode = 1;
});
