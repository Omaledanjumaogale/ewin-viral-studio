import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	return { admin: locals.user, token: locals.sessionToken ?? '' };
};
