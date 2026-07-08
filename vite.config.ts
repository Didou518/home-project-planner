import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import tailwindcss from '@tailwindcss/vite';

// Version de build = version package.json + hash de commit court. Sur Vercel,
// VERCEL_GIT_COMMIT_SHA est fourni ; en local on lit git ; sinon 'dev'.
const pkg = JSON.parse(readFileSync('./package.json', 'utf-8')) as {
	version: string;
};
const commit =
	process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
	(() => {
		try {
			return execSync('git rev-parse --short HEAD').toString().trim();
		} catch {
			return 'dev';
		}
	})();
const appVersion = `${pkg.version}+${commit}`;

// https://vite.dev/config/
export default defineConfig({
	// __APP_VERSION__ : constante injectée à la compilation (cf. src/global.d.ts).
	define: {
		__APP_VERSION__: JSON.stringify(appVersion),
	},
	plugins: [
		react(),
		tailwindcss(),
		{
			// Émet /version.json (URL stable, non hashée) = version du build
			// déployé. L'app le sonde pour détecter une nouvelle version.
			name: 'emit-version-json',
			writeBundle(options) {
				const dir = options.dir ?? 'dist';
				writeFileSync(
					path.join(dir, 'version.json'),
					JSON.stringify({ version: appVersion })
				);
			},
		},
	],
	resolve: {
		alias: {
			'@': path.resolve(__dirname, './src'),
		},
	},
});
