const { join } = require('node:path');

const ROOT_DIR = join(__dirname, '..', '..');
const BLOCKLISTS_DIR = join(ROOT_DIR, 'blocklists');

module.exports = {
	ROOT_DIR,
	BLOCKLISTS_DIR,
	LISTS_DIR: join(ROOT_DIR, 'lists'),
	TEMPLATES_DIR: join(BLOCKLISTS_DIR, 'templates'),
	GENERATED_DIR: join(BLOCKLISTS_DIR, 'generated'),
	CACHE_DIR: join(BLOCKLISTS_DIR, 'cache'),
	WHITELIST_FILE: join(ROOT_DIR, 'whitelists', 'main.txt'),
	DOWNLOAD_SCRIPT: join(ROOT_DIR, 'bash', 'download.sh'),
};
