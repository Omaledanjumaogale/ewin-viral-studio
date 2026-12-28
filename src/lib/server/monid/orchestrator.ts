import { monidClient } from './client';
import { platformForPath } from './constants';
import { extractItems, normalizeSource } from './normalizer';
import type { MonidPlatform, ResearchRun } from './types';

export type ResearchRequest = {
	query: string;
	platforms?: MonidPlatform[];
	subreddit?: string;
	channel?: string;
	profile?: string;
};

export type ResearchResult = {
	run: ResearchRun;
	sources: Array<{ platform: MonidPlatform; source: ReturnType<typeof normalizeSource>; raw: Record<string, unknown> }>;
	errors: Array<{ platform: MonidPlatform; error: string }>;
};

const SEARCH_PATHS: Record<MonidPlatform, string> = {
	tiktok: '/free/tiktok/search',
	youtube: '/free/youtube/search',
	reddit: '/free/reddit/search'
};

export async function runResearch(req: ResearchRequest, platform?: unknown): Promise<ResearchResult> {
	const query = req.query.trim().slice(0, 200);
	const platforms: MonidPlatform[] = req.platforms && req.platforms.length ? req.platforms : ['reddit', 'youtube', 'tiktok'];
	const startedAt = new Date().toISOString();
	const run: ResearchRun = {
		query,
		filters: { platforms, subreddit: req.subreddit, channel: req.channel, profile: req.profile },
		status: 'running',
		startedAt,
		finishedAt: null,
		quotaUsed: 0,
		summary: null,
		error: null
	};

	const sources: ResearchResult['sources'] = [];
	const errors: ResearchResult['errors'] = [];
	let quotaUsed = 0;

	for (const p of platforms) {
		const path = SEARCH_PATHS[p];
		try {
			const res = await monidClient.run(path, { query }, platform);
			if (!res.ok) {
				errors.push({ platform: p, error: res.error || `HTTP ${res.status}` });
				continue;
			}
			quotaUsed += 1;
			const items = extractItems(res.data);
			for (const item of items.slice(0, 25)) {
				sources.push({ platform: p, source: normalizeSource(item, p), raw: item });
			}
		} catch (err) {
			errors.push({ platform: p, error: err instanceof Error ? err.message : String(err) });
		}
	}

	run.status = errors.length === platforms.length ? 'failed' : 'completed';
	run.finishedAt = new Date().toISOString();
	run.quotaUsed = quotaUsed;
	run.summary = `Found ${sources.length} source(s) across ${platforms.length} platform(s); ${errors.length} error(s).`;

	return { run, sources, errors };
}