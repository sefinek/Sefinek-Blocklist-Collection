const { CronJob } = require('cron');
const { execFile } = require('node:child_process');
const path = require('node:path');
const resolveGoodBots = require('../../scripts/resolve-good-bots.js');

const TIMEZONE = 'Europe/Warsaw';
const SCRIPTS_DIR = path.join(__dirname, '..', '..', 'scripts');

const runScript = name => new Promise(resolve => {
	execFile('node', [path.join(SCRIPTS_DIR, name)], (err, stdout, stderr) => {
		if (stdout?.trim()) console.log(`[cron:${name}]`, stdout.trim());
		if (stderr?.trim()) console.error(`[cron:${name}]`, stderr.trim());
		if (err) console.error(`[cron:${name}] exited with error:`, err.message);
		resolve();
	});
});

const schedule = (name, cronTime, onTick) => CronJob.from({
	name,
	cronTime,
	onTick,
	start: true,
	timeZone: TIMEZONE,
	waitForCompletion: true,
	errorHandler: err => console.error(`[cron:${name}]`, err.message),
});

const startCronJobs = () => {
	// Every Monday at 03:30 - rebuild and apply the Worker edge-cache route list.
	// Offset from the watchdog's 03:00 run - both read and write data/edge-routes.json.
	schedule('refresh-worker-routes', '30 3 * * 1', () => runScript('refresh-worker-routes.js'));

	// Every 3 hours - watch Workers Free daily usage, emergency-remove routes if close to the cap
	schedule('worker-usage-watchdog', '0 */3 * * *', () => runScript('worker-usage-watchdog.js'));

	// Every 2 minutes - resolve newly-seen IPs against tcpdata-server's good-bots list in bulk.
	// Runs in-process (not via runScript) to reuse the already-open Redis connection at this frequency.
	schedule('resolve-good-bots', '*/2 * * * *', () => resolveGoodBots());
};

module.exports = startCronJobs;
