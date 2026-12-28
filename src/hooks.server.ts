import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import { CONVEX_URL } from './lib/config';

export const SESSION_COOKIE = 'ewin_session';

type ServerUser = { _id: string; name: string; email: string; role: string; org: string; accountType?: string; status?: string };

async function getUserFromToken(token: string | undefined): Promise<ServerUser | null> {
	if (!token) return null;
	try {
		const client = new ConvexHttpClient(CONVEX_URL);
		return (await client.query(anyApi.auth.me, { token })) as ServerUser | null;
	} catch {
		return null;
	}
}

const memberPaths = ['/workspace', '/sell', '/withdraw', '/marketplace/order', '/settings', '/content', '/passport'];
const ewinWorkspacePaths = ['/studio', '/sources', '/campaigns', '/hooks', '/assets', '/publishing', '/analytics', '/skills', '/software', '/social'];

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	const user = await getUserFromToken(token);
	event.locals.user = user;
	event.locals.sessionToken = user ? token ?? null : null;

	const path = event.url.pathname;
	const isAdminArea = path === '/admin' || path.startsWith('/admin/');
	const isAdminLogin = path === '/admin/login';
	const isAuthPage = path === '/login' || path === '/signup';

	if (isAdminArea && !isAdminLogin) {
		if (!user) throw redirect(303, `/admin/login?next=${encodeURIComponent(path)}`);
		if (user.role !== 'super_admin') throw redirect(303, '/workspace');
	}
	if (isAdminLogin && user?.role === 'super_admin') {
		throw redirect(303, '/admin');
	}
	if ((isAuthPage || isAdminLogin) && user) {
		throw redirect(303, user.role === 'super_admin' ? '/admin' : '/workspace');
	}
	if (memberPaths.some((p) => path === p || path.startsWith(p + '/'))) {
		if (!user) throw redirect(303, `/login?next=${encodeURIComponent(path)}`);
	}
	if (ewinWorkspacePaths.some((p) => path === p || path.startsWith(p + '/'))) {
		if (!user) throw redirect(303, `/login?next=${encodeURIComponent(path)}`);
		const role = user.role === 'super_admin' || user.email.trim().toLowerCase() === 'omaledanjumaogale@gmail.com'
			? 'super_admin'
			: user.role;
		if (role !== 'super_admin' && role !== 'staff') throw redirect(303, '/workspace');
	}

	return resolve(event);
};
