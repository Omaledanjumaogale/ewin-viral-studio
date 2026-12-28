import type { QueryCtx, MutationCtx } from '../_generated/server';
import type { Doc } from '../_generated/dataModel';
import { ConvexError } from 'convex/values';

export const ADMIN_EMAIL = 'omaledanjumaogale@gmail.com';
export const SUPER_ADMIN_ROLE = 'super_admin';

export type Role = 'super_admin' | 'staff' | 'creator' | 'client';

export function normalizeEmail(email: string) {
	return email.trim().toLowerCase();
}

export function normalizeCountry(country: string | undefined) {
	const value = (country ?? '').trim().slice(0, 60);
	return value || 'Nigeria';
}

export function currencyForCountry(country: string | undefined) {
	const value = normalizeCountry(country).toLowerCase();
	return value === 'nigeria' || value === 'ng' || value === 'nga' ? 'NGN' : 'USD';
}

export function normalizeRole(role: string | undefined, email: string): Role {
	if (normalizeEmail(email) === ADMIN_EMAIL) return 'super_admin';
	const value = (role ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
	if (value === 'super_admin' || value === 'admin') return 'super_admin';
	if (value === 'staff' || value === 'ewin_staff' || value === 'internal') return 'staff';
	if (value === 'client' || value === 'buyer') return 'client';
	return 'creator';
}

export function publicUser(user: Doc<'users'>) {
	return {
		_id: user._id,
		name: user.name,
		email: user.email,
		role: normalizeRole(user.role, user.email),
		org: user.org,
		accountType: user.accountType ?? (normalizeRole(user.role, user.email) === 'client' ? 'client' : 'creator'),
		status: user.status,
		country: user.country ?? 'Nigeria',
		currency: user.currency ?? 'NGN',
		hubUserId: user.hubUserId,
		hubLinkedAt: user.hubLinkedAt,
		createdAt: user.createdAt
	};
}

export type PublicUser = ReturnType<typeof publicUser>;

export async function userForToken(ctx: QueryCtx | MutationCtx, token: string | undefined | null) {
	if (!token) return null;
	const session = await ctx.db
		.query('sessions')
		.withIndex('by_token', (q) => q.eq('token', token))
		.unique();
	if (!session) return null;
	if (session.expiresAt < Date.now()) {
		await ctx.db.delete(session._id);
		return null;
	}
	const user = await ctx.db.get(session.userId);
	if (!user || user.status !== 'active') return null;
	return user;
}

export async function requireUser(ctx: QueryCtx | MutationCtx, token: string | undefined | null, roles?: Role[]) {
	const user = await userForToken(ctx, token);
	if (!user) throw new ConvexError('Please sign in to continue.');
	const role = normalizeRole(user.role, user.email);
	if (roles && !roles.includes(role)) {
		throw new ConvexError('You do not have permission to do this.');
	}
	return { user, role, email: normalizeEmail(user.email) };
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx, token: string | undefined | null) {
	const user = await userForToken(ctx, token);
	if (!user) throw new ConvexError('Please sign in as the super admin.');
	const role = normalizeRole(user.role, user.email);
	if (role !== 'super_admin') throw new ConvexError('Only the super admin can do this.');
	return { user, role, email: normalizeEmail(user.email) };
}
