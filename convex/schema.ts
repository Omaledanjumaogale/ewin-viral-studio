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
		createdAt: v.string(),
		ownerEmail: v.optional(v.string()),
		description: v.optional(v.string()),
		websiteUrl: v.optional(v.string()),
		youtubeUrl: v.optional(v.string()),
		category: v.optional(v.string()),
		status: v.optional(v.string())
	}).index('by_owner', ['ownerEmail']),
	users: defineTable({
		name: v.string(),
		email: v.string(),
		role: v.string(),
		org: v.string(),
		status: v.string(),
		accountType: v.optional(v.string()),
		passwordHash: v.optional(v.string()),
		createdAt: v.string()
	}).index('by_email', ['email']),
	sessions: defineTable({
		userId: v.id('users'),
		token: v.string(),
		createdAt: v.string(),
		expiresAt: v.number()
	})
		.index('by_token', ['token'])
		.index('by_user', ['userId']),
	subscriptions: defineTable({
		userEmail: v.string(),
		plan: v.string(),
		amountKobo: v.number(),
		status: v.string(),
		reference: v.string(),
		startedAt: v.string(),
		currentPeriodEnd: v.string()
	}).index('by_user', ['userEmail']),
	brandUploads: defineTable({
		brandId: v.id('brands'),
		ownerEmail: v.string(),
		kind: v.string(),
		title: v.string(),
		url: v.string(),
		description: v.string(),
		createdAt: v.string()
	}).index('by_brand', ['brandId']),
	offers: defineTable({
		brandId: v.id('brands'),
		ownerEmail: v.string(),
		title: v.string(),
		description: v.string(),
		priceKobo: v.number(),
		deliverableType: v.string(),
		approvalHours: v.number(),
		status: v.string(),
		createdAt: v.string()
	})
		.index('by_brand', ['brandId'])
		.index('by_owner', ['ownerEmail']),
	orders: defineTable({
		brandId: v.id('brands'),
		offerId: v.id('offers'),
		brandName: v.string(),
		offerTitle: v.string(),
		sellerEmail: v.string(),
		buyerEmail: v.string(),
		amountKobo: v.number(),
		platformFeeKobo: v.number(),
		sellerAmountKobo: v.number(),
		approvalHours: v.number(),
		status: v.string(),
		paymentRef: v.optional(v.string()),
		paidAt: v.optional(v.string()),
		deliveredAt: v.optional(v.string()),
		approvalDeadline: v.optional(v.string()),
		approvedAt: v.optional(v.string()),
		releasedAt: v.optional(v.string()),
		deliverable: v.optional(
			v.object({
				title: v.string(),
				summary: v.string(),
				script: v.string(),
				captions: v.array(v.string()),
				hashtags: v.array(v.string()),
				posterSvg: v.string()
			})
		),
		createdAt: v.string()
	})
		.index('by_buyer', ['buyerEmail'])
		.index('by_seller', ['sellerEmail'])
		.index('by_status', ['status']),
	mouSignatures: defineTable({
		orderId: v.id('orders'),
		buyerName: v.string(),
		buyerSignedAt: v.optional(v.string()),
		sellerName: v.string(),
		sellerSignedAt: v.optional(v.string()),
		body: v.string(),
		createdAt: v.string()
	}).index('by_order', ['orderId']),
	ledger: defineTable({
		userEmail: v.string(),
		kind: v.string(),
		category: v.string(),
		description: v.string(),
		amountKobo: v.number(),
		orderId: v.optional(v.id('orders')),
		createdAt: v.string()
	}).index('by_user', ['userEmail']),
	withdrawals: defineTable({
		userEmail: v.string(),
		amountKobo: v.number(),
		bankName: v.string(),
		accountNumber: v.string(),
		accountName: v.string(),
		status: v.string(),
		createdAt: v.string(),
		processedAt: v.optional(v.string())
	}).index('by_user', ['userEmail'])
});
