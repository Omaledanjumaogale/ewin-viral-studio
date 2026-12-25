import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
	campaigns: defineTable({
		name: v.string(),
		brief: v.string(),
		status: v.string(),
		audience: v.string(),
		franchise: v.string(),
		assets: v.number(),
		created: v.string(),
		ownerEmail: v.optional(v.string())
	}),
	sources: defineTable({
		title: v.string(),
		type: v.string(),
		platform: v.string(),
		rights: v.string(),
		duration: v.string(),
		transcript: v.boolean()
	}),
	hooks: defineTable({
		text: v.string(),
		score: v.number(),
		timeRange: v.string(),
		source: v.string()
	}),
	skills: defineTable({
		skillId: v.string(),
		version: v.string(),
		category: v.string(),
		risk: v.string(),
		status: v.string(),
		description: v.string(),
		invocations: v.number()
	}),
	assets: defineTable({
		name: v.string(),
		type: v.string(),
		format: v.string(),
		status: v.string(),
		duration: v.optional(v.string())
	}),
	auditEvents: defineTable({
		ts: v.string(),
		action: v.string(),
		detail: v.string(),
		actorEmail: v.optional(v.string())
	}),
	organizations: defineTable({
		name: v.string(),
		plan: v.string(),
		seats: v.number(),
		createdAt: v.string()
	}),
	brands: defineTable({
		name: v.string(),
		orgName: v.optional(v.string()),
		createdAt: v.string()
	}),
	users: defineTable({
		name: v.string(),
		email: v.string(),
		role: v.string(),
		org: v.string(),
		status: v.string(),
		passwordHash: v.optional(v.string()),
		createdAt: v.string()
	}).index('by_email', ['email'])
});
