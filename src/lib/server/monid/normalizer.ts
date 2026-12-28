import type { MonidPlatform, SocialMetricSnapshot, SocialSource } from './types';

function str(v: unknown): string | null {
	if (v === null || v === undefined) return null;
	const s = String(v).trim();
	return s ? s : null;
}
function num(v: unknown): number | null {
	if (v === null || v === undefined) return null;
	const n = typeof v === 'number' ? v : Number(v);
	return Number.isFinite(n) ? n : null;
}
function arr(v: unknown): unknown[] {
	return Array.isArray(v) ? v : [];
}

function platformFromUrl(url: string | null): MonidPlatform | null {
	if (!url) return null;
	const u = url.toLowerCase();
	if (u.includes('tiktok.com')) return 'tiktok';
	if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
	if (u.includes('reddit.com')) return 'reddit';
	return null;
}

export function normalizeSource(raw: Record<string, unknown>, platform: MonidPlatform): SocialSource {
	const url = str(raw.url ?? raw.link ?? raw.source_url ?? raw.permalink);
	const now = new Date().toISOString();
	return {
		platform,
		externalId: str(raw.id ?? raw.video_id ?? raw.post_id ?? raw.item_id),
		url,
		sourceType: str(raw.type ?? raw.content_type ?? 'post') ?? 'post',
		title: str(raw.title ?? raw.text ?? raw.description ?? raw.caption),
		author: str(raw.author ?? raw.channel ?? raw.creator ?? raw.subreddit ?? raw.username),
		publishedAt: str(raw.published_at ?? raw.created_at ?? raw.posted_at ?? raw.timestamp),
		firstSeenAt: now,
		lastSeenAt: now
	};
}

export function normalizeMetricSnapshot(
	raw: Record<string, unknown>,
	platform: MonidPlatform,
	entityId: string
): SocialMetricSnapshot {
	const url = str(raw.url ?? raw.link ?? raw.source_url ?? raw.permalink);
	return {
		entityId,
		platform,
		platformItemId: str(raw.id ?? raw.video_id ?? raw.post_id ?? raw.item_id),
		sourceUrl: url,
		observedAt: new Date().toISOString(),
		publishedAt: str(raw.published_at ?? raw.created_at ?? raw.posted_at ?? raw.timestamp),
		views: num(raw.views ?? raw.view_count ?? raw.play_count),
		likes: num(raw.likes ?? raw.like_count ?? raw.digg_count ?? raw.upvotes),
		comments: num(raw.comments ?? raw.comment_count ?? raw.reply_count),
		shares: num(raw.shares ?? raw.share_count ?? raw.retweet_count),
		score: num(raw.score ?? raw.upvote_ratio ?? null),
		metricSource: 'monid-free-endpoint',
		retrievalStatus: 'success'
	};
}

export function extractItems(data: unknown): Record<string, unknown>[] {
	if (Array.isArray(data)) return data.filter((x) => x && typeof x === 'object') as Record<string, unknown>[];
	if (data && typeof data === 'object') {
		const d = data as Record<string, unknown>;
		for (const key of ['items', 'results', 'data', 'videos', 'posts', 'comments', 'transcript', 'segments']) {
			const v = d[key];
			if (Array.isArray(v)) return v.filter((x) => x && typeof x === 'object') as Record<string, unknown>[];
		}
		// single object
		return [d];
	}
	return [];
}

export function inferPlatform(data: unknown, fallback: MonidPlatform | null): MonidPlatform | null {
	const items = extractItems(data);
	const first = items[0];
	if (first && typeof first === 'object') {
		const url = str((first as Record<string, unknown>).url ?? (first as Record<string, unknown>).link);
		const p = platformFromUrl(url);
		if (p) return p;
	}
	return fallback;
}