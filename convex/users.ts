import { query, mutation, internalQuery, internalMutation } from './_generated/server';
import { v, ConvexError } from 'convex/values';
import { normalizeEmail, normalizeRole, publicUser, requireAdmin } from './lib/auth';

export const list = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		await requireAdmin(ctx, args.token);
		const users = await ctx.db.query('users').order('desc').collect();
		return users.map(publicUser).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
	}
});

export const byIdInternal = internalQuery({
	args: { id: v.id('users') },
	handler: async (ctx, args) => ctx.db.get(args.id)
});

export const byEmailInternal = internalQuery({
	args: { email: v.string() },
	handler: async (ctx, args) =>
		ctx.db
			.query('users')
			.withIndex('by_email', (q) => q.eq('email', normalizeEmail(args.email)))
			.unique()
});

export const byEmail = query({
	args: { email: v.string() },
	handler: async (ctx, args) => {
		const user = await ctx.db
			.query('users')
			.withIndex('by_email', (q) => q.eq('email', normalizeEmail(args.email)))
			.unique();
		return user ? publicUser(user) : null;
	}
});

export const createInternal = internalMutation({
	args: {
		name: v.string(),
		email: v.string(),
		role: v.string(),
		org: v.string(),
		accountType: v.optional(v.string()),
		passwordHash: v.optional(v.string()),
		status: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const email = normalizeEmail(args.email);
		const existing = await ctx.db
			.query('users')
			.withIndex('by_email', (q) => q.eq('email', email))
			.unique();
		if (existing) throw new ConvexError('An account with this email already exists.');
		const status = args.status === 'pending' || args.status === 'disabled' || args.status === 'suspended' ? args.status : 'active';
		return ctx.db.insert('users', {
			name: args.name.trim(),
			email,
			role: normalizeRole(args.role, email),
			org: args.org,
			accountType: args.accountType,
			status,
			passwordHash: args.passwordHash,
			createdAt: new Date().toISOString().slice(0, 10)
		});
	}
});

const ROLES = ['super_admin', 'staff', 'creator', 'client'];

export const setRole = mutation({
	args: { token: v.string(), id: v.id('users'), role: v.string() },
	handler: async (ctx, args) => {
		const { user: admin } = await requireAdmin(ctx, args.token);
		const target = await ctx.db.get(args.id);
		if (!target) throw new ConvexError('User not found');
		if (normalizeEmail(target.email) === normalizeEmail(admin.email)) {
			throw new ConvexError('You cannot change your own role.');
		}
		const role = args.role.trim().toLowerCase();
		if (!ROLES.includes(role)) throw new ConvexError('Invalid role');
		await ctx.db.patch(args.id, {
			role,
			accountType: role === 'client' ? 'client' : 'creator'
		});
		return { ok: true };
	}
});

export const setStatus = mutation({
	args: { token: v.string(), id: v.id('users'), status: v.string() },
	handler: async (ctx, args) => {
		const { user: admin } = await requireAdmin(ctx, args.token);
		const target = await ctx.db.get(args.id);
		if (!target) throw new ConvexError('User not found');
		if (normalizeEmail(target.email) === normalizeEmail(admin.email)) {
			throw new ConvexError('You cannot disable your own account.');
		}
		const status = args.status === 'disabled' || args.status === 'suspended' ? args.status : 'active';
		await ctx.db.patch(args.id, { status });
		return { ok: true };
	}
});
