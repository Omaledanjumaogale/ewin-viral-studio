import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE, verifySessionToken } from '#lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.admin = await verifySessionToken(token);

	const path = event.url.pathname;
	if (path === '/admin' || path.startsWith('/admin/')) {
		const isLogin = path === '/admin/login';
		if (!isLogin && !event.locals.admin) {
			throw redirect(303, `/admin/login?next=${encodeURIComponent(path)}`);
		}
		if (isLogin && event.locals.admin) {
			throw redirect(303, '/admin');
		}
	}

	return resolve(event);
};
