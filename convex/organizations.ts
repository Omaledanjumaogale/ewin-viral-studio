import { query, mutation } from './_generated/server';
import { v } from 'convex/values';
import { requireUser } from './lib/auth';

export const list = query({
	args: {},
	handler: async (ctx) => ctx.db.query('organizations').order('desc').collect()
});

export const create = mutation({
	args: { token: v.string(), name: v.string(), plan: v.string(), seats: v.number() },
	handler: async (ctx, args) => {
		await requireUser(ctx, args.token);
		if (!args.name.trim()) throw new Error('Organization name is required');
		return ctx.db.insert('organizations', {
			name: args.name.trim(),
			plan: args.plan,
			seats: Math.max(1, Math.round(args.seats)),
			createdAt: new Date().toISOString().slice(0, 10)
		});
	}
});
