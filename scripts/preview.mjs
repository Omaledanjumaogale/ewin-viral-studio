import { existsSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

// The Cloudflare preview worker reads local variables from `.dev.vars` next to its
// generated wrangler.json. Copy the local `.dev.vars` (or `.env`) there before preview.
const destinations = ['.svelte-kit/cloudflare/worker/.dev.vars', '.svelte-kit/cloudflare/worker/server/.dev.vars'];
const source = ['.dev.vars', '.env'].find((file) => existsSync(file));

if (source) {
	for (const dest of destinations) {
		const dir = dest.slice(0, dest.lastIndexOf('/'));
		if (existsSync(dir)) {
			try {
				copyFileSync(source, dest);
			} catch {
				// preview can still run for public pages if the secret was not copied
			}
		}
	}
}

const viteBin = 'node_modules/vite/bin/vite.js';
const result = spawnSync(process.execPath, [viteBin, 'preview', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
