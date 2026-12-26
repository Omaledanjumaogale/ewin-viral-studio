import { query, mutation } from './_generated/server';
import { v } from 'convex/values';

export const list = query({
	args: {},
	handler: async (ctx) => ctx.db.query('users').order('desc').collect()
});

export const byEmail = query({
	args: { email: v.string() },
	handler: async (ctx, args) =>
		ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', args.email.toLowerCase())).unique()
});

export const create = mutation({
	args: {
		name: v.string(),
		email: v.string(),
		role: v.string(),
		org: v.string(),
		accountType: v.optional(v.string()),
		passwordHash: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const email = args.email.trim().toLowerCase();
		const existing = await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', email)).unique();
		if (existing) throw new Error('User already exists');
		return ctx.db.insert('users', {
			name: args.name.trim(),
			email,
			role: args.role,
			org: args.org,
			accountType: args.accountType,
			status: 'active',
			passwordHash: args.passwordHash,
			createdAt: new Date().toISOString().slice(0, 10)
		});
	}
});

export const setRole = mutation({
	args: { id: v.id('users'), role: v.string() },
	handler: async (ctx, args) => ctx.db.patch(args.id, { role: args.role })
});

export const setStatus = mutation({
	args: { id: v.id('users'), status: v.string() },
	handler: async (ctx, args) => ctx.db.patch(args.id, { status: args.status })
});
