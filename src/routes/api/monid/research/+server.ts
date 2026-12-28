import { json } from '@sveltejs/kit';
import { runResearch } from '#lib/server/monid';

export const POST = async ({ request, locals, platform }) => {
	const user = (locals as { user?: { role?: string; email?: string } | null }).user;
	const allowed = Boolean(user && (user.role === 'super_admin' || user.role === 'staff' || (user.email ?? '').trim().toLowerCase() === 'omaledanjumaogale@gmail.com'));
	if (!allowed) return json({ error: 'E-WIN Workspace access required.' }, { status: 403 });

	let body: { query?: string; platforms?: string[]; subreddit?: string; channel?: string; profile?: string } = {};
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body.' }, { status: 400 });
	}
	const query = String(body.query ?? '').trim();
	if (!query) return json({ error: 'query is required.' }, { status: 400 });

	const platforms = Array.isArray(body.platforms)
		? body.platforms.filter((p): p is 'tiktok' | 'youtube' | 'reddit' => ['tiktok', 'youtube', 'reddit'].includes(p))
		: undefined;

	const result = await runResearch({ query, platforms, subreddit: body.subreddit, channel: body.channel, profile: body.profile }, platform);
	return json(result);
};