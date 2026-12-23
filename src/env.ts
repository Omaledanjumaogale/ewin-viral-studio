import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Server environment variables. SvelteKit reads these at runtime on Cloudflare Workers
 * from the Worker's Variables and Secrets, and from `.env` during local development.
 */
export const variables = defineEnvVars({
	ADMIN_SESSION_SECRET: {
		schema: (value) => {
			const secret = value?.trim();
			return secret && secret.length >= 16 ? secret : undefined;
		},
		description: 'Secret key (16+ characters) used to sign admin session cookies. Set it as a Cloudflare Worker secret.'
	}
});
