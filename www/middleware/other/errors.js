exports.notFound = (req, res) => {
	res.status(404).render('errors/404.ejs');
};

exports.rateLimit = (req, res) => {
	res.status(429).render('errors/429.ejs');
};

exports.internalError = (err, req, res, next) => {
	if (res.headersSent) return next(err);

	const status = err.status || err.statusCode;
	if (status >= 400 && status < 500 && (err.expose || err instanceof URIError)) {
		console.warn(`[${status}] ${err.type || err.name}: ${req.method} - ${req.ip}`);
		return res.status(status).json({ success: false, status, message: status === 413 ? 'Request payload is too large.' : 'Invalid request.' });
	}

	console.error(err);
	res.status(500).render('errors/500.ejs');
};

exports.onTimeout = (req, res) => {
	res.status(503).render('errors/503.ejs');
};