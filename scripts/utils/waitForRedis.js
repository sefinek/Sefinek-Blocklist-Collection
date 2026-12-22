const { once } = require('node:events');

module.exports = async client => {
	if (!client.isReady) await once(client, 'ready');
};
