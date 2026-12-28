/**
 * E-WIN central hub identity connector.
 *
 * The hub uses a Better Auth session at https://ewinproject.org/api/auth/get-session.
 * When the browser sends a hub session cookie to this deployment, the server checks
 * it with the hub and returns the verified hub user. No secret is stored here.
 */
export const HUB_ORIGIN = 'https://ewinproject.org';

export type HubUser = { id: string; email: string; name: string };

export async function getHubUser(cookieHeader: string): Promise<HubUser | null> {
	if (!cookieHeader || !/better-auth/i.test(cookieHeader)) return null;
	try {
		const response = await fetch(`${HUB_ORIGIN}/api/auth/get-session`, {
			headers: { accept: 'application/json', cookie: cookieHeader },
			signal: AbortSignal.timeout(5000)
		});
		if (!response.ok) return null;
		const payload = (await response.json()) as { user?: { id?: string; email?: string; name?: string } } | null;
		const user = payload?.user;
		if (!user?.id) return null;
		return {
			id: String(user.id).slice(0, 120),
			email: String(user.email ?? '').trim().toLowerCase(),
			name: String(user.name ?? '')
		};
	} catch {
		return null;
	}
}
