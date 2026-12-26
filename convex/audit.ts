import { query, mutation } from './_generated/server';
import { v } from 'convex/values';
import { requireAdmin } from './lib/auth';

export const list = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		await requireAdmin(ctx, args.token);
		return ctx.db.query('auditEvents').order('desc').take(200);
	}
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
