import { query, mutation } from './_generated/server';
import { v } from 'convex/values';

export const list = query({
	args: {},
	handler: async (ctx) => ctx.db.query('campaigns').order('desc').collect()
});

export const create = mutation({
	args: { name: v.string(), brief: v.string(), audience: v.string(), franchise: v.string() },
	handler: async (ctx, args) => {
		return ctx.db.insert('campaigns', {
			name: args.name,
			brief: args.brief,
			status: 'draft',
			audience: args.audience,
			franchise: args.franchise,
			assets: 0,
			created: new Date().toISOString().slice(0, 10)
		});
	}
});
