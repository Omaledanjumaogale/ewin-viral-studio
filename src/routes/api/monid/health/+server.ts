import { json } from '@sveltejs/kit';
import { monidClient, getQuotaSnapshot, FREE_ENDPOINT_ALLOWLIST } from '#lib/server/monid';

export const GET = async ({ locals, platform }) => {
	const user = (locals as { user?: { role?: string; email?: string } | null }).user;
	const allowed = Boolean(user && (user.role === 'super_admin' || user.role === 'staff' || (user.email ?? '').trim().toLowerCase() === 'omaledanjumaogale@gmail.com'));
	if (!allowed) return json({ error: 'E-WIN Workspace access required.' }, { status: 403 });
	const h = monidClient.health(platform);
	return json({
		configured: h.configured,
		baseUrl: 'https://api.monid.ai',
		mcpUrl: 'https://mcp.monid.ai/v1',
		freeOnly: true,
		allowlistSize: FREE_ENDPOINT_ALLOWLIST.size,
		quota: h.quota,
		lastError: h.configured ? null : 'MONID_API_KEY is not configured server-side.'
	});
};