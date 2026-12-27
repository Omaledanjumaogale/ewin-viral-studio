import { loadEwinPlatforms } from '#lib/server/ewinKnowledge';

export const load = async ({ locals }) => {
	const user = (locals as { user?: { role?: string; email?: string } | null }).user;
	const allowed = Boolean(user && (user.role === 'super_admin' || user.role === 'staff' || (user.email ?? '').trim().toLowerCase() === 'omaledanjumaogale@gmail.com'));
	return { ewin: allowed ? await loadEwinPlatforms() : null };
};
