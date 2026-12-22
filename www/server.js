const express = require('express');
const helmet = require('helmet');
const isProd = process.env.NODE_ENV === 'production';

// Middleware imports
const timeout = require('./middleware/timeout.js');
const morgan = require('./middleware/morgan.js');
const { global: limiter } = require('./middleware/ratelimit.js');
const updateStats = require('./middleware/other/stats-redis.js');
const { notFound, internalError, onTimeout } = require('./middleware/other/errors.js');

// Create express instance
const app = express();

// Configure the app
if (isProd) app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', './www/views');

// Use middlewares
app.use(helmet({
	contentSecurityPolicy: {
		directives: {
			scriptSrc: ['\'self\'', 'https://cdn.jsdelivr.net/npm/chart.js@4.6.2/'],
			imgSrc: ['\'self\'', 'https://sefinek.net', 'https://cdn.sefinek.net'],
			connectSrc: ['\'self\'', 'https://blocklist.sefinek.net', 'ws:', 'wss:', 'https://cdn.jsdelivr.net'],
		},
	},
	crossOriginResourcePolicy: false,
}));
app.use(express.static('./www/public'));
app.use(morgan);
app.use(timeout({ ms: 10 * 1000, onTimeout }));
if (isProd) app.use(limiter);
app.use(express.json({ limit: '8kb' }));
app.use(express.urlencoded({ extended: false, limit: '8kb' }));

// Routes
const IndexRouter = require('./routes/Index.js');
const FalsePositivesRouter = require('./routes/FalsePositives.js');
const BlocklistsRouter = require('./routes/Blocklists/Index.js');
const websocket = require('./websocket.js');
const StatsRouter = require('./routes/Stats.js');
const EdgeRouter = require('./routes/Edge.js');
const DeprecatedListsRouter = require('./routes/Blocklists/Deprecated.js');

app.use(updateStats);

// Routes
app.use(IndexRouter);
app.use(FalsePositivesRouter);
app.use(DeprecatedListsRouter);
app.use(BlocklistsRouter);
app.use(StatsRouter);
app.use(EdgeRouter);


// Error handling
app.use(notFound);
app.use(internalError);

// Start the server
const { DOMAIN, NODE_ENV, PORT } = process.env;
const server = app.listen(PORT, () => process.send ? process.send('ready') : console.log(`Server running at ${DOMAIN}:${PORT}`));
websocket.attach(server, { allowedOrigin: NODE_ENV === 'production' ? DOMAIN : `${DOMAIN}:${PORT}` });

const shutdown = () => {
	websocket.close();
	server.close(() => process.exit(0));
	server.closeIdleConnections();
	setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);