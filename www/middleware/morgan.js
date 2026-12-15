const morgan = require('morgan');
const maskUrl = require('./maskUrl.js');

const skip = req => req.headers['user-agent']?.includes('Better Uptime Bot');

morgan.token('safe-url', req => maskUrl(morgan.url(req)));
morgan.token('safe-referrer', req => maskUrl(morgan.referrer(req)));

module.exports = morgan('[:status :method :response-time ms] :safe-url :user-agent :remote-addr ":safe-referrer"', { skip });
