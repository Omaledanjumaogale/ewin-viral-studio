import { redirect } from '@sveltejs/kit';
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import { SESSION_COOKIE } from '../../../hooks.server';
import { CONVEX_URL } from '#lib/config';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE);
	if (token) {
		try {
			const client = new ConvexHttpClient(CONVEX_URL);
			await client.mutation(anyApi.auth.logout, { token });
		} catch {
			// session is cleared locally even if Convex is unreachable
		}
	}
	cookies.delete(SESSION_COOKIE, { path: '/' });
	throw redirect(303, '/admin/login');
};
