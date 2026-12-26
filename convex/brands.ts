import { query, mutation } from './_generated/server';
import { v } from 'convex/values';
import { requireUser } from './lib/auth';

export const list = query({
	args: {},
	handler: async (ctx) => ctx.db.query('brands').order('desc').collect()
});

export const create = mutation({
	args: { token: v.string(), name: v.string(), orgName: v.optional(v.string()) },
	handler: async (ctx, args) => {
		const { email } = await requireUser(ctx, args.token);
		if (!args.name.trim()) throw new Error('Brand name is required');
		return ctx.db.insert('brands', {
			name: args.name.trim(),
			orgName: args.orgName,
			ownerEmail: email,
			status: 'draft',
			createdAt: new Date().toISOString().slice(0, 10)
		});
	}
});
