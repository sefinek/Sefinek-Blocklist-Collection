const validator = require('validator');

const ALLOWED_CHARS = /^[a-z0-9._-]+$/;
const MAX_LENGTH = 255;
const MAX_DOTS = 32;

module.exports = domain =>
	domain.length <= MAX_LENGTH &&
	ALLOWED_CHARS.test(domain) &&
	domain.split('.').length - 1 <= MAX_DOTS &&
	validator.isFQDN(domain, { allow_underscores: true });
