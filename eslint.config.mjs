import js from '@eslint/js';
import globals from 'globals';

export default [
	js.configs.recommended,
	{
		languageOptions: {
			ecmaVersion: 'latest',
			globals: {
				...globals.node,
			},
		},
		rules: {
			'arrow-body-style': ['warn', 'as-needed'],
			'arrow-parens': ['warn', 'as-needed'],
			'arrow-spacing': ['warn', { before: true, after: true }],
			'comma-dangle': ['warn', { arrays: 'always-multiline', objects: 'always-multiline' }],
			'comma-spacing': 'warn',
			'comma-style': 'error',
			'curly': ['error', 'multi-line', 'consistent'],
			'dot-location': ['error', 'property'],
			'eqeqeq': ['error', 'always', { null: 'ignore' }],
			'handle-callback-err': 'warn',
			'indent': ['warn', 'tab'],
			'keyword-spacing': 'warn',
			'max-nested-callbacks': ['error', { max: 4 }],
			'max-statements-per-line': ['error', { max: 2 }],
			'no-console': 'off',
			'no-else-return': 'warn',
			'no-empty': 'warn',
			'no-empty-function': 'warn',
			'no-floating-decimal': 'error',
			'no-lonely-if': 'warn',
			'no-multi-spaces': 'warn',
			'no-multiple-empty-lines': ['warn', { max: 3, maxEOF: 1, maxBOF: 0 }],
			'no-return-await': 'warn',
			'no-shadow': ['error', { allow: ['err', 'resolve', 'reject'] }],
			'no-trailing-spaces': 'warn',
			'no-unreachable': 'warn',
			'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
			'no-use-before-define': ['error', { functions: false, classes: true }],
			'no-useless-return': 'warn',
			'no-var': 'error',
			'object-curly-spacing': ['warn', 'always'],
			'object-shorthand': 'warn',
			'prefer-arrow-callback': 'warn',
			'prefer-const': 'error',
			'quotes': ['warn', 'single'],
			'semi': ['warn', 'always'],
			'space-before-blocks': 'warn',
			'space-before-function-paren': ['warn', { anonymous: 'never', named: 'never', asyncArrow: 'always' }],
			'space-in-parens': 'warn',
			'space-infix-ops': 'warn',
			'space-unary-ops': 'warn',
			'spaced-comment': 'warn',
			'wrap-regex': 'warn',
			'yoda': 'error',
		},
	},
	{
		files: ['www/public/**/*.js'],
		languageOptions: {
			sourceType: 'module',
			globals: {
				...globals.browser,
				Chart: 'readonly',
			},
		},
		rules: {
			'no-redeclare': ['error', { builtinGlobals: false }],
		},
	},
	{
		files: ['cloudflare/**/*.js'],
		languageOptions: {
			sourceType: 'module',
			globals: {
				...globals.worker,
				caches: 'readonly',
			},
		},
	},
];
