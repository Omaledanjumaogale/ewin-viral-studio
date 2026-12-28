import { env as cloudflareEnv } from 'cloudflare:workers';
import type { AiBinding } from './ingest';

/**
 * Resolve the Workers AI binding. SvelteKit 3's Cloudflare adapter exposes
 * bindings through the `cloudflare:workers` env module (not event.platform),
 * so check that first and keep a platform fallback for other runtimes.
 */
export function getAiBinding(platform?: unknown): AiBinding | undefined {
	const candidate = platform as
		| { AI?: AiBinding; env?: { AI?: AiBinding } }
		| undefined;
	if (candidate?.env?.AI) return candidate.env.AI;
	if (candidate?.AI) return candidate.AI;
	try {
		const env = cloudflareEnv as unknown as { AI?: AiBinding } | undefined;
		return env?.AI;
	} catch {
		return undefined;
	}
}
