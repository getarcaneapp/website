import { defineConfig } from 'vite-plus';

export default defineConfig({
	fmt: {
		useTabs: true,
		singleQuote: true,
		trailingComma: 'none',
		printWidth: 120,
		sortPackageJson: { sortScripts: true },
		sortImports: true,
		sortTailwindcss: {
			stylesheet: './src/styles/global.css',
			attributes: ['class'],
			functions: ['clsx', 'cn'],
			preserveWhitespace: true
		},
		ignorePatterns: ['static/**', 'src/content/**']
	},
	staged: {
		'*': [
			'biome lint --write --no-errors-on-unmatched --files-ignore-unknown=true',
			'vp fmt --no-error-on-unmatched-pattern'
		]
	}
});
