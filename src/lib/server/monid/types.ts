// Canonical types for the Monid social-intelligence integration.
// Keep these small and serialisable so they can cross the server boundary.

export type MonidPlatform = 'tiktok' | 'youtube' | 'reddit';

export type FreeEndpointPath =
	| '/free/tiktok/search'
	| '/free/tiktok/profile'
	| '/free/tiktok/videos'
	| '/free/tiktok/video'
	| '/free/tiktok/comments'
	| '/free/tiktok/transcript'
	| '/free/youtube/search'
	| '/free/youtube/video'
	| '/free/youtube/channel'
	| '/free/youtube/channel-videos'
	| '/free/youtube/transcript'
	| '/free/youtube/comments'
	| '/free/reddit/search'
	| '/free/reddit/subreddit-posts'
	| '/free/reddit/post'
	| '/free/reddit/comments'
	| '/free/reddit/user';

export type EndpointPriceCheck = {
	path: string;
	isAllowlisted: boolean;
	price: number | null; // null when unknown
	isFree: boolean;
	checkedAt: string;
	reason?: string;
};

export type QuotaSnapshot = {
	hourlyUsed: number;
	hourlyLimit: number;
	dailyUsed: number;
	dailyLimit: number;
	resetAtUtc: string; // next UTC midnight
	hourResetAt: string; // next hour boundary
};

export type MonidCallAudit = {
	endpoint: string;
	platform: MonidPlatform | null;
	priceChecked: boolean;
	price: number | null;
	calledAt: string;
	status: 'success' | 'blocked' | 'rate_limited' | 'error' | 'empty';
	durationMs: number;
	quotaConsumed: boolean;
	error?: string;
};

export type SocialSource = {
	id?: string;
	platform: MonidPlatform;
	externalId: string | null;
	url: string | null;
	sourceType: string;
	title: string | null;
	author: string | null;
	publishedAt: string | null;
	firstSeenAt: string;
	lastSeenAt: string;
};

export type SocialMetricSnapshot = {
	entityId: string;
	platform: MonidPlatform;
	platformItemId: string | null;
	sourceUrl: string | null;
	observedAt: string;
	publishedAt: string | null;
	views: number | null;
	likes: number | null;
	comments: number | null;
	shares: number | null;
	score: number | null;
	metricSource: string;
	retrievalStatus: 'success' | 'partial' | 'unavailable';
};

export type ResearchRun = {
	id?: string;
	query: string;
	filters: Record<string, unknown>;
	status: 'queued' | 'running' | 'completed' | 'failed' | 'blocked';
	startedAt: string;
	finishedAt: string | null;
	quotaUsed: number;
	summary: string | null;
	error: string | null;
};

export type HealthStatus = {
	configured: boolean;
	baseUrl: string;
	mcpUrl: string;
	freeOnly: true;
	allowlistSize: number;
	quota: QuotaSnapshot;
	lastError: string | null;
};