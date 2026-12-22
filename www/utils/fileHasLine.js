const { open } = require('node:fs/promises');

const LINE_FEED = 0x0a;
const CARRIAGE_RETURN = 0x0d;

// Streams the file, because holding all lists in memory takes over 1 GB per worker.
// The first line is never matched, generated lists always start with a comment.
module.exports = async (file, line, chunkBytes = 1024 * 1024) => {
	const needle = Buffer.from(`\n${line}`);
	const buffer = Buffer.allocUnsafe(needle.length + chunkBytes);
	const handle = await open(file);
	let carried = 0;

	try {
		for (;;) {
			const { bytesRead } = await handle.read(buffer, carried, chunkBytes, null);
			const end = carried + bytesRead;
			const data = buffer.subarray(0, end);

			for (let index = data.indexOf(needle); index !== -1; index = data.indexOf(needle, index + 1)) {
				const next = index + needle.length;
				if (next === end ? !bytesRead : data[next] === LINE_FEED || data[next] === CARRIAGE_RETURN) return true;
			}

			if (!bytesRead) return false;

			// A match can span two reads
			carried = Math.min(needle.length, end);
			buffer.copy(buffer, 0, end - carried, end);
		}
	} finally {
		await handle.close();
	}
};
