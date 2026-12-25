import { query, mutation } from './_generated/server';
import { v } from 'convex/values';

export const list = query({
	args: {},
	handler: async (ctx) => ctx.db.query('auditEvents').order('desc').take(200)
});

export const log = mutation({
	args: { action: v.string(), detail: v.string(), actorEmail: v.optional(v.string()) },
	handler: async (ctx, args) => {
		return ctx.db.insert('auditEvents', {
			ts: new Date().toISOString(),
			action: args.action,
			detail: args.detail,
			actorEmail: args.actorEmail
		});
	}
});
