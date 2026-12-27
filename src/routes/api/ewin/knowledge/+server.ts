import { json } from '@sveltejs/kit';
import { loadEwinPlatforms } from '#lib/server/ewinKnowledge';

export const GET = async ({ locals }) => {
	const user = (locals as { user?: { role?: string; email?: string } | null }).user;
	const allowed = Boolean(user && (user.role === 'super_admin' || user.role === 'staff' || (user.email ?? '').trim().toLowerCase() === 'omaledanjumaogale@gmail.com'));
	if (!allowed) return json({ error: 'E-WIN Workspace access required.' }, { status: 403 });
	return json(await loadEwinPlatforms(), { headers: { 'cache-control': 'private, max-age=300' } });
};
