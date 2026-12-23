import { defineEnvVars } from '@sveltejs/kit/env';

const optionalSecret = (value: string | undefined) => {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
};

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
		description: 'Secret key (16+ characters) used to sign session cookies. Set it as a Cloudflare Worker secret.'
	},
	COMPOSIO_API_KEY: {
		schema: optionalSecret,
		description: 'Optional Composio project API key (x-api-key). Enables publishing through Composio connected accounts.'
	},
	TREG_TOKEN: {
		schema: optionalSecret,
		description: 'Optional treg org token (X-Treg-Token). Enables publishing through treg end-user connections.'
	}
});
