// Monid connection constants. Only the free SFT endpoint paths listed here may be invoked.
export const MONID_BASE_URL = 'https://api.monid.ai';
export const MONID_FREE_PROVIDER = 'sft';
export const MONID_MCP_URL = 'https://mcp.monid.ai/v1';
export const MONID_DASHBOARD_URL = 'https://app.monid.ai';

// Strict free-only allowlist (section 2.2 of the integration skill).
export const FREE_ENDPOINT_ALLOWLIST: ReadonlySet<string> = new Set<string>([
	'/free/tiktok/search',
	'/free/tiktok/profile',
	'/free/tiktok/videos',
	'/free/tiktok/video',
	'/free/tiktok/comments',
	'/free/tiktok/transcript',
	'/free/youtube/search',
	'/free/youtube/video',
	'/free/youtube/channel',
	'/free/youtube/channel-videos',
	'/free/youtube/transcript',
	'/free/youtube/comments',
	'/free/reddit/search',
	'/free/reddit/subreddit-posts',
	'/free/reddit/post',
	'/free/reddit/comments',
	'/free/reddit/user'
]);

// Conservative internal quota (below provider's published 50/hour, 200/day social).
export const INTERNAL_HOURLY_LIMIT = 40;
export const INTERNAL_DAILY_LIMIT = 160;
export const INTERNAL_TOTAL_DAILY_LIMIT = 300;

export function platformForPath(path: string): 'tiktok' | 'youtube' | 'reddit' | null {
	if (path.startsWith('/free/tiktok/')) return 'tiktok';
	if (path.startsWith('/free/youtube/')) return 'youtube';
	if (path.startsWith('/free/reddit/')) return 'reddit';
	return null;
}
