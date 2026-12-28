import { json } from '@sveltejs/kit';
import { monidClient } from '#lib/server/monid';

export const POST = async ({ request, locals, platform }) => {
	const user = (locals as { user?: { role?: string; email?: string } | null }).user;
	const allowed = Boolean(user && (user.role === 'super_admin' || user.role === 'staff' || (user.email ?? '').trim().toLowerCase() === 'omaledanjumaogale@gmail.com'));
	if (!allowed) return json({ error: 'E-WIN Workspace access required.' }, { status: 403 });

	let body: { endpoint?: string; input?: Record<string, unknown> } = {};
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body.' }, { status: 400 });
	}
	const endpoint = String(body.endpoint ?? '').trim();
	if (!endpoint) return json({ error: 'endpoint is required.' }, { status: 400 });
	const input = body.input && typeof body.input === 'object' ? body.input : {};

	const result = await monidClient.run(endpoint, input, platform);
	return json(result, { status: result.ok ? 200 : result.status || 500 });
};