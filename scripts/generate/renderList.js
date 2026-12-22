const LINE_FEED = 0x0a;

const fullDate = new Intl.DateTimeFormat('en-US', {
	year: 'numeric',
	month: 'long',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit',
	timeZone: 'UTC',
	timeZoneName: 'short',
});

// YYYYMMDDHH, must never decrease or RPZ secondaries stop updating
const toSerial = date => date.toISOString().slice(0, 13).replace(/\D/g, '');

// Cuts only at line ends, a rule cut in half breaks the config of the DNS server loading it
const splitLines = (buffer, maxBytes) => {
	const chunks = [];
	let start = 0;

	while (buffer.length - start > maxBytes) {
		const end = buffer.lastIndexOf(LINE_FEED, start + maxBytes - 1) + 1;
		if (end <= start) throw new Error(`A single line exceeds ${maxBytes} bytes`);
		chunks.push(buffer.subarray(start, end));
		start = end;
	}

	chunks.push(buffer.subarray(start));
	return chunks;
};

const renderList = ({ format, header, domains, date, maxBytes }) => {
	const preamble = format.toPreamble(toSerial(date));
	const fullHeader = header
		.replace(/^#/gm, format.comment)
		.replace('{Format}', format.release)
		.replace('{LastUpdate}', `${fullDate.format(date)} | ${date.toISOString()}`);

	const chunks = splitLines(Buffer.from(`${preamble}${[fullHeader, ...format.toLines(domains)].join('\n')}\n`), maxBytes);
	if (chunks.length === 1) return chunks;

	const notice = `${format.comment} The file consists of several individual parts.\n`;
	return chunks.map((chunk, index) => Buffer.concat([Buffer.from(index ? notice + preamble : notice), chunk]));
};

const renderRetiredPart = ({ format, date }) =>
	Buffer.from(`${format.comment} This part is empty, the list no longer needs it.\n${format.toPreamble(toSerial(date))}`);

module.exports = { splitLines, renderList, renderRetiredPart };
