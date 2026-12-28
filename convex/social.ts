import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { requireUser } from './lib/auth';

function nowIso() {
	return new Date().toISOString();
}

export const saveResearchRun = mutation({
	args: {
		token: v.string(),
		query: v.string(),
		filters: v.optional(v.any()),
		status: v.string(),
		quotaUsed: v.number(),
		summary: v.optional(v.string()),
		error: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const { email } = await requireUser(ctx, args.token);
		const startedAt = nowIso();
		const id = await ctx.db.insert('socialResearchRuns', {
			query: args.query.slice(0, 200),
			filters: args.filters,
			status: args.status.slice(0, 40),
			startedAt,
			finishedAt: nowIso(),
			quotaUsed: args.quotaUsed,
			summary: args.summary?.slice(0, 2000),
			error: args.error?.slice(0, 2000),
			ownerEmail: email
		});
		return { id };
	}
});

export const listResearchRuns = query({
	args: { token: v.string(), limit: v.optional(v.number()) },
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		const limit = Math.min(Math.max(args.limit ?? 20, 1), 100);
		if (role === 'super_admin' || role === 'staff') {
			return await ctx.db.query('socialResearchRuns').order('desc').take(limit);
		}
		return await ctx.db
			.query('socialResearchRuns')
			.withIndex('by_owner', (q) => q.eq('ownerEmail', email))
			.order('desc')
			.take(limit);
	}
});