import type { LayoutServerLoad } from './$types';
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import { CONVEX_URL } from '#lib/config';
import { getHubUser } from '#lib/server/hub';

type LayoutUser = { _id?: string; name: string; email: string; role: string; org: string; hubUserId?: string; country?: string; currency?: string };

export const load: LayoutServerLoad = async ({ locals, request }) => {
	const cookieHeader = request.headers.get('cookie') ?? '';
	const hubUser = await getHubUser(cookieHeader);
	let user = (locals.user as LayoutUser | null) ?? null;
	const token = locals.sessionToken ?? null;

	// Link the Viral Studio account to the verified central hub user ID when it is not linked yet.
	if (user && token && hubUser && user.hubUserId !== hubUser.id) {
		try {
			const client = new ConvexHttpClient(CONVEX_URL);
			await client.mutation(anyApi.users.linkHub, { token, hubUserId: hubUser.id, source: 'hub-session' });
			user = { ...user, hubUserId: hubUser.id };
		} catch {
			// keep the existing account data if linking is not available
		}
	}

	return {
		user,
		sessionToken: token,
		hubIdentity: hubUser ? { linked: Boolean(user?.hubUserId), hubUserId: hubUser.id, name: hubUser.name, email: hubUser.email } : null
	};
};
