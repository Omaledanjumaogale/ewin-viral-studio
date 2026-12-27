/**
 * Read-only E-WIN Project knowledge for the restricted E-WIN Workspace.
 *
 * The loader reads only the public E-WIN platform registry over HTTPS from the
 * allowlisted Hub origin and keeps a small field whitelist. It never forwards
 * cookies, member records, wallet data or private Hub functions.
 */
const HUB_ORIGIN = 'https://ewinproject.org';
const MAX_PLATFORMS = 64;

export type EwinPlatform = {
	id: string;
	name: string;
	tagline: string;
	domain: string;
	sector: string;
	pillar: string;
};

export type EwinKnowledge = {
	available: boolean;
	source: string;
	fetchedAt: string;
	platforms: EwinPlatform[];
};

function clean(value: unknown, max: number): string {
	return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function safeEwinDomain(value: unknown): string {
	const domain = clean(value, 120).replace(/\/$/, '');
	return /^https:\/\/[a-z0-9-]+\.ewinproject\.org$/.test(domain) ? domain : '';
}

export async function loadEwinPlatforms(): Promise<EwinKnowledge> {
	const empty: EwinKnowledge = { available: false, source: `${HUB_ORIGIN}/api/platforms`, fetchedAt: new Date().toISOString(), platforms: [] };
	try {
		const response = await fetch(`${HUB_ORIGIN}/api/platforms`, {
			headers: { accept: 'application/json', 'user-agent': 'ewin-viral-studio/1.0' },
			signal: AbortSignal.timeout(8000)
		});
		if (!response.ok) return empty;
		const payload = (await response.json()) as { platforms?: unknown[] };
		if (!Array.isArray(payload.platforms)) return empty;
		const platforms = payload.platforms.slice(0, MAX_PLATFORMS).map((row) => {
			const item = (row ?? {}) as Record<string, unknown>;
			return {
				id: clean(item.id, 48),
				name: clean(item.name, 80),
				tagline: clean(item.tagline, 240),
				domain: safeEwinDomain(item.domain),
				sector: clean(item.sector, 60),
				pillar: clean(item.pillar, 40)
			};
		}).filter((row) => /^[a-z0-9-]{2,48}$/.test(row.id) && row.name.length >= 2);
		return { available: true, source: `${HUB_ORIGIN}/api/platforms`, fetchedAt: new Date().toISOString(), platforms };
	} catch {
		return empty;
	}
}
