import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { createSessionToken, isAdminAuthConfigured, SESSION_COOKIE, verifyCredentials } from '#lib/server/auth';

export const actions = {
	default: async ({ request, cookies, url }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');
		if (!email || !password) {
			return fail(400, { error: 'Enter your email and password.', email });
		}
		const ok = await verifyCredentials(email, password);
		if (!ok) {
			return fail(400, { error: 'Invalid email or password.', email });
		}
		if (!isAdminAuthConfigured()) {
			return fail(503, {
				error: 'Admin sign-in is not configured. Add ADMIN_SESSION_SECRET as a Cloudflare Worker secret (or in .env locally) and try again.',
				email
			});
		}
		const token = await createSessionToken(email.toLowerCase());
		cookies.set(SESSION_COOKIE, token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: !dev,
			maxAge: 60 * 60 * 8
		});
		const next = url.searchParams.get('next');
		throw redirect(303, next && next.startsWith('/admin') ? next : '/admin');
	}
};
