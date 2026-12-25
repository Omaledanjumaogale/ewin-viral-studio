import { query, mutation } from './_generated/server';
import { v } from 'convex/values';

export const list = query({
	args: {},
	handler: async (ctx) => ctx.db.query('organizations').order('desc').collect()
});

export const create = mutation({
	args: { name: v.string(), plan: v.string(), seats: v.number() },
	handler: async (ctx, args) => {
		return ctx.db.insert('organizations', {
			name: args.name.trim(),
			plan: args.plan,
			seats: args.seats,
			createdAt: new Date().toISOString().slice(0, 10)
		});
	}
});
