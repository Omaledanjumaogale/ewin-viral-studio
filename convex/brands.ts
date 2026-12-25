import { query, mutation } from './_generated/server';
import { v } from 'convex/values';

export const list = query({
	args: {},
	handler: async (ctx) => ctx.db.query('brands').order('desc').collect()
});

export const create = mutation({
	args: { name: v.string(), orgName: v.optional(v.string()) },
	handler: async (ctx, args) => {
		return ctx.db.insert('brands', {
			name: args.name.trim(),
			orgName: args.orgName,
			createdAt: new Date().toISOString().slice(0, 10)
		});
	}
});
