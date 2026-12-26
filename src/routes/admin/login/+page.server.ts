import { fail, redirect } from '@sveltejs/kit';
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import { SESSION_COOKIE } from '../../../hooks.server';
import { errorMessage } from '#lib/marketplace';

export const actions = {
	default: async ({ request, cookies, url }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');
		if (!email || !password) {
			return fail(400, { error: 'Enter your email and password.', email });
		}
		const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
		if (!convexUrl) {
			return fail(503, { error: 'The Convex URL is not configured for this deployment.', email });
		}
		try {
			const client = new ConvexHttpClient(convexUrl);
			const result = (await client.action(anyApi.auth.login, { email, password })) as {
				token: string;
				user: { email: string; role: string };
			};
			if (!result?.user || result.user.role !== 'super_admin') {
				return fail(403, { error: 'This account is not the super admin.', email });
			}
			cookies.set(SESSION_COOKIE, result.token, {
				path: '/',
				httpOnly: true,
				sameSite: 'lax',
				secure: url.protocol === 'https:',
				maxAge: 60 * 60 * 24 * 30
			});
			const next = url.searchParams.get('next');
			throw redirect(303, next && next.startsWith('/admin') ? next : '/admin');
		} catch (err) {
			if (err && typeof err === 'object' && 'status' in err && 'location' in err) throw err;
			return fail(400, { error: errorMessage(err, 'Could not sign in. Try again.'), email });
		}
	}
};
