import { mutation, query } from './_generated/server';
import { v, ConvexError } from 'convex/values';
import { normalizeEmail, requireAdmin, requireUser } from './lib/auth';

function nowIso() {
	return new Date().toISOString();
}

function cleanText(value: string | undefined, max = 20000) {
	return typeof value === 'string' ? value.slice(0, max) : undefined;
}

export const saveRun = mutation({
	args: {
		token: v.string(),
		campaignId: v.optional(v.string()),
		campaignName: v.optional(v.string()),
		items: v.array(
			v.object({
				title: v.string(),
				kind: v.string(),
				format: v.optional(v.string()),
				hook: v.optional(v.string()),
				text: v.optional(v.string())
			})
		)
	},
	handler: async (ctx, args) => {
		const { user, role, email } = await requireUser(ctx, args.token);
		const createdAt = nowIso();
		const ids = [];
		for (const item of args.items.slice(0, 40)) {
			const title = item.title.trim().slice(0, 160);
			if (!title) continue;
			ids.push(
				await ctx.db.insert('contents', {
					ownerEmail: email,
					ownerId: user._id,
					hubUserId: user.hubUserId ?? user._id,
					workspace: role === 'super_admin' || role === 'staff' ? 'E-WIN HQ' : 'Creator workspace',
					title,
					kind: item.kind.slice(0, 40),
					format: item.format?.slice(0, 40),
					hook: cleanText(item.hook, 400),
					campaignId: args.campaignId?.slice(0, 120),
					campaignName: cleanText(args.campaignName, 160),
					source: 'studio',
					text: cleanText(item.text),
					createdAt
				})
			);
		}
		await ctx.db.insert('auditEvents', {
			ts: createdAt,
			action: 'content.saved',
			detail: `${ids.length} generated item(s) saved from ${args.campaignName ?? 'production run'}`,
			actorEmail: email
		});
		return { ids };
	}
});

export const listMine = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		if (role === 'super_admin') {
			return ctx.db.query('contents').order('desc').take(300);
		}
		return ctx.db.query('contents').withIndex('by_owner', (q) => q.eq('ownerEmail', normalizeEmail(email))).order('desc').take(300);
	}
});

export const listAll = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		await requireAdmin(ctx, args.token);
		return ctx.db.query('contents').order('desc').take(500);
	}
});

export const remove = mutation({
	args: { token: v.string(), id: v.id('contents') },
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		const item = await ctx.db.get(args.id);
		if (!item) throw new ConvexError('Content item not found');
		if (role !== 'super_admin' && normalizeEmail(item.ownerEmail) !== normalizeEmail(email)) {
			throw new ConvexError('You can only delete your own content.');
		}
		await ctx.db.delete(args.id);
		await ctx.db.insert('auditEvents', {
			ts: nowIso(),
			action: 'content.deleted',
			detail: `${item.title} (${item.kind})`,
			actorEmail: email
		});
		return { ok: true };
	}
});
