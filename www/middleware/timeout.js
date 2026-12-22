const LATE_METHODS = ['setHeader', 'setHeaders', 'appendHeader', 'removeHeader', 'write', 'end', 'sendFile'];

// `ms` counts time without traffic on the socket, so an upload in progress is not cut off.
// Used again on a route it overrides the global limit, and without `onTimeout` the global handler stays.
module.exports = ({ ms, onTimeout }) => (req, res, next) => {
	if (onTimeout) {
		// Shadows Node's own `req.signal`, which does not abort on the timeout
		const controller = new AbortController();
		Object.defineProperty(req, 'signal', { value: controller.signal, configurable: true });
		res.once('close', () => {
			if (!res.writableFinished) controller.abort(new Error('Client disconnected'));
		});

		res.removeAllListeners('timeout');
		res.on('timeout', () => {
			if (res.headersSent) return;
			controller.abort(new Error('Request timed out'));

			// A handler that finishes after the timeout would otherwise write to a closed response
			const { end } = res;
			res.end = (...args) => {
				const result = end.apply(res, args);
				for (const method of LATE_METHODS) res[method] = () => res;
				return result;
			};

			res.setHeader('Connection', 'close');
			onTimeout(req, res);
		});
	}

	res.setTimeout(ms);
	next();
};
