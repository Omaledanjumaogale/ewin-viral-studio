import { query, mutation, action, internalMutation, internalQuery } from './_generated/server';
import type { QueryCtx, MutationCtx, ActionCtx } from './_generated/server';
import { v, ConvexError } from 'convex/values';
import { api, internal } from './_generated/api';
import { ADMIN_EMAIL, requireAdmin, requireUser } from './lib/auth';

export { ADMIN_EMAIL };
export const SUBSCRIPTION_KOBO = 1_000_000; // ₦10,000 in kobo
export const SUBSCRIPTION_USD_CENTS = 1_000; // $10 for members outside Nigeria
export const USD_RATE_NGN = 1_600; // 1 USD = ₦1,600
export const COMMISSION_RATE = 0.25;

export function minorForCurrency(kobo: number, currency?: string) {
	return currency === 'USD' ? Math.round((kobo / 100 / USD_RATE_NGN) * 100) : Math.round(kobo);
}

export function koboForMinor(minor: number, currency?: string) {
	return currency === 'USD' ? Math.round((minor / 100) * USD_RATE_NGN * 100) : Math.round(minor);
}

async function actionUser(ctx: ActionCtx, token: string) {
	const user = await ctx.runQuery(api.auth.me, { token });
	if (!user) throw new ConvexError('Please sign in to continue.');
	return user;
}

async function actionAdmin(ctx: ActionCtx, token: string) {
	const user = await actionUser(ctx, token);
	if (user.role !== 'super_admin' && user.email !== ADMIN_EMAIL) {
		throw new ConvexError('Only the super admin can do this.');
	}
	return user;
}

function nowIso() {
	return new Date().toISOString();
}

function env(key: string): string | undefined {
	const p = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process;
	return p?.env?.[key];
}

function paystackConfigured() {
	return Boolean(env('PAYSTACK_SECRET_KEY'));
}

function money(kobo: number, currency = 'NGN') {
	if (currency === 'USD') {
		return '$' + (kobo / 100 / USD_RATE_NGN).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}
	return '₦' + (kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function getSubscriptionStatus(ctx: QueryCtx | MutationCtx, email: string) {
	const normalized = email.trim().toLowerCase();
	if (normalized === ADMIN_EMAIL) {
		return { active: true, admin: true, currentPeriodEnd: null as string | null, subscription: null };
	}
	const subs = await ctx.db
		.query('subscriptions')
		.withIndex('by_user', (q) => q.eq('userEmail', normalized))
		.order('desc')
		.collect();
	const latest = subs.find((s) => s.status === 'active' && new Date(s.currentPeriodEnd).getTime() > Date.now());
	return {
		active: Boolean(latest),
		admin: false,
		currentPeriodEnd: latest?.currentPeriodEnd ?? null,
		subscription: latest ?? null
	};
}

async function requireSeller(ctx: MutationCtx, email: string) {
	const normalized = email.trim().toLowerCase();
	const status = await getSubscriptionStatus(ctx, normalized);
	if (!status.active) {
		throw new ConvexError('An active monthly seller subscription is required. Subscribe in your seller workspace first.');
	}
	return normalized;
}

function buildMou(input: {
	brandName: string;
	offerTitle: string;
	offerDescription: string;
	sellerEmail: string;
	buyerEmail: string;
	amountKobo: number;
	approvalHours: number;
	orderId: string;
	currency?: string;
}) {
	const feeKobo = input.sellerEmail === ADMIN_EMAIL ? 0 : Math.round(input.amountKobo * COMMISSION_RATE);
	const sellerKobo = input.amountKobo - feeKobo;
	const cur = input.currency ?? 'NGN';
	return `MEMORANDUM OF UNDERSTANDING
E-WIN Viral Studio Marketplace

Order reference: ${input.orderId}
Date: ${new Date().toUTCString()}

PARTIES
Seller / Content Producer: ${input.sellerEmail} ("Seller") for the brand "${input.brandName}".
Buyer / Client: ${input.buyerEmail} ("Client").

SCOPE OF WORK
The Seller will produce and deliver the following promotional content for the brand "${input.brandName}":
Offer: ${input.offerTitle}
Details: ${input.offerDescription || 'Promotional content pack generated from the brand details and uploaded material.'}

FEES AND PAYMENT
Total fee: ${money(input.amountKobo, cur)}.
The Client pays the full fee into the E-WIN Viral Studio escrow before production starts.
Platform commission: ${money(feeKobo, cur)} (${Math.round((feeKobo / input.amountKobo) * 100)}%). Seller net payout: ${money(sellerKobo, cur)}.
${feeKobo === 0 ? 'This order is executed by the platform administrator, so the administrator receives 100% of the fee.' : 'The platform receives 25% of the fee and the Seller receives 75%.'}

DELIVERY AND APPROVAL
The Seller will deliver the content pack within the order workspace.
The Client has an approval window of ${input.approvalHours} hour(s) (between 1 and 24 hours) after delivery to review the content and either approve or reject it.
Escrowed funds are released automatically to the Seller only after the Client approves the content.
If the Client rejects the content or does not approve it within the window, either party may ask the platform administrator to resolve the dispute, release the funds or refund the Client.

OBLIGATIONS
The Seller confirms that the uploaded material, brand details, website and video links are owned or licensed for this promotion, and will deliver content that matches the offer.
The Client confirms that the brand details and material submitted are accurate and lawful, and that the fee is due on delivery of the agreed content.
Both parties agree to fulfil their obligations in good faith. Either party may enforce or sue for breach of this Memorandum if payment has been made and the other party fails to perform.

ELECTRONIC SIGNATURE
Typing a full name in the signature field is the electronic signature of that party and makes this Memorandum binding on that party.

Client signature: ___________________    Date: ___________
Seller signature: ___________________    Date: ___________
`;
}

async function recomputeSellerAmounts(ctx: MutationCtx, orderId: string, release: boolean) {
	const order = await ctx.db.get(orderId as never);
	if (!order) throw new ConvexError('Order not found');
	const typed = order as unknown as {
		_id: string;
		amountKobo: number;
		platformFeeKobo: number;
		sellerAmountKobo: number;
		sellerEmail: string;
		buyerEmail: string;
		brandName: string;
	};
	if (release) {
		await ctx.db.insert('ledger', {
			userEmail: typed.sellerEmail,
			kind: 'credit',
			category: 'sale',
			description: `Sale released: ${typed.brandName}`,
			amountKobo: typed.sellerAmountKobo,
			orderId: orderId as never,
			createdAt: nowIso()
		});
		if (typed.platformFeeKobo > 0) {
			await ctx.db.insert('ledger', {
				userEmail: ADMIN_EMAIL,
				kind: 'credit',
				category: 'commission',
				description: `Platform commission (25%): ${typed.brandName}`,
				amountKobo: typed.platformFeeKobo,
				orderId: orderId as never,
				createdAt: nowIso()
			});
		}
	}
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

export const getSubscription = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const { email } = await requireUser(ctx, args.token);
		return getSubscriptionStatus(ctx, email);
	}
});

export const listMarketplaceBrands = query({
	args: {},
	handler: async (ctx) => {
		const brands = await ctx.db.query('brands').order('desc').collect();
		const published = brands.filter((b) => b.status === 'published');
		const result = [];
		for (const brand of published) {
			const offers = (await ctx.db.query('offers').withIndex('by_brand', (q) => q.eq('brandId', brand._id)).collect())
				.filter((o) => o.status === 'published')
				.sort((a, b) => a.priceKobo - b.priceKobo);
			const uploads = await ctx.db.query('brandUploads').withIndex('by_brand', (q) => q.eq('brandId', brand._id)).collect();
			const seller = brand.ownerEmail
				? await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', brand.ownerEmail!)).unique()
				: null;
			result.push({ brand, offers, uploadCount: uploads.length, sellerName: seller?.name ?? 'E-WIN Studio' });
		}
		return result;
	}
});

export const getBrand = query({
	args: { brandId: v.id('brands') },
	handler: async (ctx, args) => {
		const brand = await ctx.db.get(args.brandId);
		if (!brand) return null;
		const offers = await ctx.db.query('offers').withIndex('by_brand', (q) => q.eq('brandId', args.brandId)).order('desc').collect();
		const uploads = await ctx.db.query('brandUploads').withIndex('by_brand', (q) => q.eq('brandId', args.brandId)).order('desc').collect();
		const seller = brand.ownerEmail
			? await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', brand.ownerEmail!)).unique()
			: null;
		return { brand, offers, uploads, seller: seller ? { name: seller.name, email: seller.email } : null };
	}
});

export const myBrands = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const { email } = await requireUser(ctx, args.token);
		const brands = await ctx.db.query('brands').withIndex('by_owner', (q) => q.eq('ownerEmail', email)).order('desc').collect();
		const result = [];
		for (const brand of brands) {
			const offers = await ctx.db.query('offers').withIndex('by_brand', (q) => q.eq('brandId', brand._id)).order('desc').collect();
			const uploads = await ctx.db.query('brandUploads').withIndex('by_brand', (q) => q.eq('brandId', brand._id)).collect();
			result.push({ brand, offers, uploads });
		}
		return result;
	}
});

export const myOrders = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const { email } = await requireUser(ctx, args.token);
		const asBuyer = await ctx.db.query('orders').withIndex('by_buyer', (q) => q.eq('buyerEmail', email)).order('desc').collect();
		const asSeller = await ctx.db.query('orders').withIndex('by_seller', (q) => q.eq('sellerEmail', email)).order('desc').collect();
		const seen = new Set<string>();
		const merged = [];
		for (const o of [...asBuyer, ...asSeller]) {
			if (seen.has(o._id)) continue;
			seen.add(o._id);
			merged.push(o);
		}
		return merged.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
	}
});

export const getOrderInternal = internalQuery({
	args: { orderId: v.id('orders') },
	handler: async (ctx, args) => {
		const order = await ctx.db.get(args.orderId);
		if (!order) return null;
		const mou = await ctx.db.query('mouSignatures').withIndex('by_order', (q) => q.eq('orderId', args.orderId)).unique();
		const brand = await ctx.db.get(order.brandId);
		return { order, mou, brand };
	}
});

export const getOrder = query({
	args: { orderId: v.id('orders'), token: v.string() },
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		const order = await ctx.db.get(args.orderId);
		if (!order) return null;
		if (role !== 'super_admin' && order.buyerEmail !== email && order.sellerEmail !== email) {
			throw new ConvexError('You do not have access to this order.');
		}
		const mou = await ctx.db.query('mouSignatures').withIndex('by_order', (q) => q.eq('orderId', args.orderId)).unique();
		const brand = await ctx.db.get(order.brandId);
		return { order, mou, brand };
	}
});

export const wallet = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const { user, email, role } = await requireUser(ctx, args.token);
		const ledger = await ctx.db.query('ledger').withIndex('by_user', (q) => q.eq('userEmail', email)).order('desc').collect();
		const withdrawals = await ctx.db.query('withdrawals').withIndex('by_user', (q) => q.eq('userEmail', email)).order('desc').collect();
		let balanceKobo = 0;
		let earnedKobo = 0;
		for (const entry of ledger) {
			if (entry.kind === 'credit') {
				balanceKobo += entry.amountKobo;
				if (entry.category === 'sale') earnedKobo += entry.amountKobo;
			} else {
				balanceKobo -= entry.amountKobo;
			}
		}
		return {
			balanceKobo: Math.max(0, balanceKobo),
			earnedKobo,
			ledger,
			withdrawals,
			admin: role === 'super_admin',
			currency: user.currency ?? 'NGN',
			country: user.country ?? 'Nigeria',
			hubUserId: user.hubUserId ?? null,
			hubLinked: Boolean(user.hubUserId),
			accountId: user._id ?? null
		};
	}
});

export const adminData = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		await requireAdmin(ctx, args.token);
		const orders = await ctx.db.query('orders').order('desc').take(200);
		const subscriptions = await ctx.db.query('subscriptions').order('desc').take(200);
		const withdrawals = await ctx.db.query('withdrawals').order('desc').take(200);
		const users = await ctx.db.query('users').order('desc').take(500);
		const brands = await ctx.db.query('brands').order('desc').take(200);
		let grossKobo = 0;
		let commissionKobo = 0;
		for (const o of orders) {
			if (o.status === 'released') {
				grossKobo += o.amountKobo;
				commissionKobo += o.platformFeeKobo;
			}
		}
		const activeSubs = subscriptions.filter((s) => s.status === 'active' && new Date(s.currentPeriodEnd).getTime() > Date.now());
		const pendingWithdrawalsKobo = withdrawals
			.filter((w) => w.status === 'pending')
			.reduce((sum, w) => sum + w.amountKobo, 0);
		return {
			orders,
			subscriptions,
			withdrawals,
			users,
			brands,
			stats: {
				orders: orders.length,
				releasedOrders: orders.filter((o) => o.status === 'released').length,
				grossKobo,
				commissionKobo,
				activeSubscriptions: activeSubs.length,
				subscriptionRevenueKobo: activeSubs.length * SUBSCRIPTION_KOBO,
				pendingWithdrawalsKobo
			}
		};
	}
});

/* ------------------------------------------------------------------ */
/* Subscription mutations                                              */
/* ------------------------------------------------------------------ */

export const activateSubscriptionInternal = internalMutation({
	args: { email: v.string(), reference: v.string(), currency: v.optional(v.string()) },
	handler: async (ctx, args) => {
		const email = args.email.trim().toLowerCase();
		const start = new Date();
		const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
		await ctx.db.insert('subscriptions', {
			userEmail: email,
			plan: 'creator_monthly',
			amountKobo: args.currency === 'USD' ? SUBSCRIPTION_USD_CENTS : SUBSCRIPTION_KOBO,
			currency: args.currency === 'USD' ? 'USD' : 'NGN',
			status: 'active',
			reference: args.reference,
			startedAt: start.toISOString(),
			currentPeriodEnd: end.toISOString()
		});
		await ctx.db.insert('auditEvents', {
			ts: nowIso(),
			action: 'marketplace.subscription_activated',
			detail: `Subscription active until ${end.toISOString()} · ref ${args.reference}`,
			actorEmail: email
		});
		return { ok: true, currentPeriodEnd: end.toISOString() };
	}
});

export const adminActivateSubscription = mutation({
	args: { token: v.string(), userEmail: v.string() },
	handler: async (ctx, args) => {
		await requireAdmin(ctx, args.token);
		const email = args.userEmail.trim().toLowerCase();
		const start = new Date();
		const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
		const target = await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', email)).unique();
		const currency = target?.currency === 'USD' ? 'USD' : 'NGN';
		await ctx.db.insert('subscriptions', {
			userEmail: email,
			plan: 'creator_monthly',
			amountKobo: currency === 'USD' ? SUBSCRIPTION_USD_CENTS : SUBSCRIPTION_KOBO,
			currency,
			status: 'active',
			reference: 'ADMIN-' + Date.now(),
			startedAt: start.toISOString(),
			currentPeriodEnd: end.toISOString()
		});
		await ctx.db.insert('auditEvents', {
			ts: nowIso(),
			action: 'marketplace.subscription_activated',
			detail: `Manual activation by admin until ${end.toISOString()}`,
			actorEmail: email
		});
		return { ok: true };
	}
});

/* ------------------------------------------------------------------ */
/* Seller mutations                                                    */
/* ------------------------------------------------------------------ */

export const createBrand = mutation({
	args: {
		token: v.string(),
		name: v.string(),
		description: v.string(),
		websiteUrl: v.optional(v.string()),
		youtubeUrl: v.optional(v.string()),
		category: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const { user, email, role } = await requireUser(ctx, args.token);
		if (role === 'client') throw new ConvexError('Client accounts cannot publish brands. Use a creator or business account.');
		await requireSeller(ctx, email);
		if (!args.name.trim()) throw new ConvexError('Brand name is required');
		const id = await ctx.db.insert('brands', {
			name: args.name.trim(),
			orgName: args.name.trim(),
			ownerEmail: email,
			ownerId: user._id,
			hubUserId: user.hubUserId ?? user._id,
			description: args.description.trim(),
			websiteUrl: args.websiteUrl?.trim() || undefined,
			youtubeUrl: args.youtubeUrl?.trim() || undefined,
			category: args.category?.trim() || 'General',
			status: 'published',
			createdAt: nowIso()
		});
		await ctx.db.insert('auditEvents', {
			ts: nowIso(),
			action: 'marketplace.brand_created',
			detail: `${args.name.trim()} created by ${email}`,
			actorEmail: email
		});
		return id;
	}
});

export const setBrandStatus = mutation({
	args: { brandId: v.id('brands'), token: v.string(), status: v.string() },
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		const brand = await ctx.db.get(args.brandId);
		if (!brand) throw new ConvexError('Brand not found');
		if (brand.ownerEmail !== email && role !== 'super_admin') throw new ConvexError('Not your brand');
		await ctx.db.patch(args.brandId, { status: args.status === 'published' ? 'published' : 'draft' });
	}
});

export const addBrandUpload = mutation({
	args: {
		brandId: v.id('brands'),
		token: v.string(),
		kind: v.string(),
		title: v.string(),
		url: v.string(),
		description: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		const brand = await ctx.db.get(args.brandId);
		if (!brand) throw new ConvexError('Brand not found');
		if (brand.ownerEmail !== email && role !== 'super_admin') throw new ConvexError('You can only add material to your own brand');
		if (!args.title.trim()) throw new ConvexError('Title is required');
		const id = await ctx.db.insert('brandUploads', {
			brandId: args.brandId,
			ownerEmail: email,
			kind: args.kind,
			title: args.title.trim(),
			url: args.url.trim(),
			description: args.description?.trim() ?? '',
			createdAt: nowIso()
		});
		await ctx.db.insert('auditEvents', {
			ts: nowIso(),
			action: 'marketplace.upload_added',
			detail: `${args.kind} upload "${args.title}" for ${brand.name}`,
			actorEmail: email
		});
		return id;
	}
});

export const createOffer = mutation({
	args: {
		brandId: v.id('brands'),
		token: v.string(),
		title: v.string(),
		description: v.string(),
		priceKobo: v.number(),
		deliverableType: v.string(),
		approvalHours: v.number()
	},
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		if (role === 'client') throw new ConvexError('Client accounts cannot create offers.');
		const brand = await ctx.db.get(args.brandId);
		if (!brand) throw new ConvexError('Brand not found');
		await requireSeller(ctx, email);
		if (brand.ownerEmail !== email && role !== 'super_admin') throw new ConvexError('You can only create offers for your own brand');
		if (!args.title.trim()) throw new ConvexError('Offer title is required');
		if (!Number.isFinite(args.priceKobo) || args.priceKobo < 100_000) throw new ConvexError('Minimum price is ₦1,000');
		const hours = Math.round(args.approvalHours);
		if (hours < 1 || hours > 24) throw new ConvexError('Approval window must be between 1 and 24 hours');
		const id = await ctx.db.insert('offers', {
			brandId: args.brandId,
			ownerEmail: email,
			title: args.title.trim(),
			description: args.description.trim(),
			priceKobo: Math.round(args.priceKobo),
			deliverableType: args.deliverableType,
			approvalHours: hours,
			status: 'published',
			createdAt: nowIso()
		});
		await ctx.db.insert('auditEvents', {
			ts: nowIso(),
			action: 'marketplace.offer_created',
			detail: `${args.title.trim()} · ${money(Math.round(args.priceKobo))} · ${hours}h approval · ${brand.name}`,
			actorEmail: email
		});
		return id;
	}
});

export const setOfferStatus = mutation({
	args: { offerId: v.id('offers'), token: v.string(), status: v.string() },
	handler: async (ctx, args) => {
		const { email, role } = await requireUser(ctx, args.token);
		const offer = await ctx.db.get(args.offerId);
		if (!offer) throw new ConvexError('Offer not found');
		if (offer.ownerEmail !== email && role !== 'super_admin') throw new ConvexError('Not your offer');
		await ctx.db.patch(args.offerId, { status: args.status === 'published' ? 'published' : 'draft' });
	}
});

/* ------------------------------------------------------------------ */
/* Order lifecycle                                                     */
/* ------------------------------------------------------------------ */

export const createOrder = mutation({
	args: { offerId: v.id('offers'), token: v.string() },
	handler: async (ctx, args) => {
		const { user, email } = await requireUser(ctx, args.token);
		const offer = await ctx.db.get(args.offerId);
		if (!offer) throw new ConvexError('Offer not found');
		if (offer.status !== 'published') throw new ConvexError('This offer is not available');
		if (offer.ownerEmail === email) throw new ConvexError('You cannot buy your own offer');
		const brand = await ctx.db.get(offer.brandId);
		if (!brand) throw new ConvexError('Brand not found');
		const currency = user.currency === 'USD' ? 'USD' : 'NGN';
		const amountKobo = offer.priceKobo;
		const platformFeeKobo = offer.ownerEmail === ADMIN_EMAIL ? 0 : Math.round(amountKobo * COMMISSION_RATE);
		const sellerAmountKobo = amountKobo - platformFeeKobo;
		const createdAt = nowIso();
		const orderId = await ctx.db.insert('orders', {
			brandId: offer.brandId,
			offerId: offer._id,
			brandName: brand.name,
			offerTitle: offer.title,
			sellerEmail: offer.ownerEmail,
			buyerEmail: email,
			amountKobo,
			platformFeeKobo,
			sellerAmountKobo,
			approvalHours: offer.approvalHours,
			currency,
			status: 'mou_pending',
			createdAt
		});
		const body = buildMou({
			brandName: brand.name,
			offerTitle: offer.title,
			offerDescription: offer.description,
			sellerEmail: offer.ownerEmail,
			buyerEmail: email,
			amountKobo,
			approvalHours: offer.approvalHours,
			orderId,
			currency
		});
		await ctx.db.insert('mouSignatures', {
			orderId,
			buyerName: '',
			sellerName: '',
			body,
			createdAt
		});
		await ctx.db.insert('auditEvents', {
			ts: createdAt,
			action: 'marketplace.order_created',
			detail: `${brand.name} · ${offer.title} · ${money(amountKobo, currency)}`,
			actorEmail: email
		});
		return orderId;
	}
});

export const signMou = mutation({
	args: {
		orderId: v.id('orders'),
		token: v.string(),
		role: v.string(),
		name: v.string()
	},
	handler: async (ctx, args) => {
		const { email, role: userRole } = await requireUser(ctx, args.token);
		const order = await ctx.db.get(args.orderId);
		if (!order) throw new ConvexError('Order not found');
		const mou = await ctx.db.query('mouSignatures').withIndex('by_order', (q) => q.eq('orderId', args.orderId)).unique();
		if (!mou) throw new ConvexError('MOU not found');
		const name = args.name.trim();
		if (name.length < 2) throw new ConvexError('Type your full name to sign');
		const now = nowIso();
		if (args.role === 'buyer') {
			if (order.buyerEmail !== email) throw new ConvexError('Only the client can sign as buyer');
			await ctx.db.patch(mou._id, { buyerName: name, buyerSignedAt: now });
		} else if (args.role === 'seller') {
			if (order.sellerEmail !== email && userRole !== 'super_admin') throw new ConvexError('Only the seller can sign as seller');
			await ctx.db.patch(mou._id, { sellerName: name, sellerSignedAt: now });
		} else {
			throw new ConvexError('Invalid signer role');
		}
		const updated = await ctx.db.get(mou._id);
		if (updated?.buyerSignedAt && updated?.sellerSignedAt && order.status === 'mou_pending') {
			await ctx.db.patch(args.orderId, { status: 'pending_payment' });
		}
		await ctx.db.insert('auditEvents', {
			ts: now,
			action: 'marketplace.mou_signed',
			detail: `${args.role} signed MOU for order ${args.orderId}`,
			actorEmail: email
		});
		return { ok: true };
	}
});

export const markOrderPaidInternal = mutation({
	args: { orderId: v.id('orders'), reference: v.string() },
	handler: async (ctx, args) => {
		const order = await ctx.db.get(args.orderId);
		if (!order) throw new ConvexError('Order not found');
		if (order.status === 'paid' || order.status === 'delivered' || order.status === 'released') return;
		if (order.status !== 'pending_payment') throw new ConvexError('Both parties must sign the MOU before payment');
		const paidAt = nowIso();
		await ctx.db.patch(args.orderId, { status: 'paid', paidAt, paymentRef: args.reference });
		await ctx.db.insert('auditEvents', {
			ts: paidAt,
			action: 'marketplace.order_paid',
			detail: `Payment received ${money(order.amountKobo)} · ref ${args.reference} · order ${args.orderId}`,
			actorEmail: order.buyerEmail
		});
		await ctx.scheduler.runAfter(0, api.marketplace.generateDeliverable, { orderId: args.orderId });
	}
});

export const saveDeliverableInternal = mutation({
	args: {
		orderId: v.id('orders'),
		deliverable: v.object({
			title: v.string(),
			summary: v.string(),
			script: v.string(),
			captions: v.array(v.string()),
			hashtags: v.array(v.string()),
			posterSvg: v.string()
		})
	},
	handler: async (ctx, args) => {
		const order = await ctx.db.get(args.orderId);
		if (!order) throw new ConvexError('Order not found');
		const deliveredAt = new Date();
		const deadline = new Date(deliveredAt.getTime() + Math.max(1, Math.min(24, order.approvalHours)) * 60 * 60 * 1000);
		await ctx.db.patch(args.orderId, {
			status: 'delivered',
			deliverable: args.deliverable,
			deliveredAt: deliveredAt.toISOString(),
			approvalDeadline: deadline.toISOString()
		});
		await ctx.db.insert('auditEvents', {
			ts: deliveredAt.toISOString(),
			action: 'marketplace.content_generated',
			detail: `Content pack delivered for ${order.brandName}. Approval deadline ${deadline.toISOString()}`,
			actorEmail: order.sellerEmail
		});
		const seller = await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', order.sellerEmail)).unique();
		await ctx.db.insert('contents', {
			ownerEmail: order.sellerEmail,
			ownerId: seller?._id,
			hubUserId: seller?.hubUserId ?? seller?._id,
			workspace: 'Marketplace order',
			title: args.deliverable.title,
			kind: 'marketplace-pack',
			format: 'script + captions + poster',
			hook: args.deliverable.summary,
			campaignId: args.orderId,
			campaignName: order.brandName,
			source: 'marketplace',
			text: `${args.deliverable.summary}\n\n${args.deliverable.script}\n\nCaptions:\n${args.deliverable.captions.join('\n')}\n\nHashtags: ${args.deliverable.hashtags.join(' ')}`,
			createdAt: deliveredAt.toISOString()
		});
	}
});

export const approveOrder = mutation({
	args: { orderId: v.id('orders'), token: v.string() },
	handler: async (ctx, args) => {
		const { email } = await requireUser(ctx, args.token);
		const order = await ctx.db.get(args.orderId);
		if (!order) throw new ConvexError('Order not found');
		if (order.buyerEmail !== email) throw new ConvexError('Only the client can approve this delivery');
		if (order.status !== 'delivered') throw new ConvexError('This order is not waiting for approval');
		const approvedAt = nowIso();
		await ctx.db.patch(args.orderId, { status: 'released', approvedAt, releasedAt: approvedAt });
		await recomputeSellerAmounts(ctx, args.orderId, true);
		await ctx.db.insert('auditEvents', {
			ts: approvedAt,
			action: 'marketplace.order_approved',
			detail: `Client approved ${order.brandName}. Released ${money(order.sellerAmountKobo)} to seller and ${money(order.platformFeeKobo)} commission.`,
			actorEmail: email
		});
		return { ok: true };
	}
});

export const rejectOrder = mutation({
	args: { orderId: v.id('orders'), token: v.string(), reason: v.optional(v.string()) },
	handler: async (ctx, args) => {
		const { email } = await requireUser(ctx, args.token);
		const order = await ctx.db.get(args.orderId);
		if (!order) throw new ConvexError('Order not found');
		if (order.buyerEmail !== email) throw new ConvexError('Only the client can reject this delivery');
		if (order.status !== 'delivered') throw new ConvexError('This order is not waiting for approval');
		await ctx.db.patch(args.orderId, { status: 'disputed' });
		await ctx.db.insert('auditEvents', {
			ts: nowIso(),
			action: 'marketplace.order_disputed',
			detail: `Client rejected delivery for ${order.brandName}: ${args.reason?.trim() || 'No reason given'}`,
			actorEmail: email
		});
		return { ok: true };
	}
});

export const adminResolveOrder = mutation({
	args: { token: v.string(), orderId: v.id('orders'), decision: v.string() },
	handler: async (ctx, args) => {
		await requireAdmin(ctx, args.token);
		const order = await ctx.db.get(args.orderId);
		if (!order) throw new ConvexError('Order not found');
		if (!['delivered', 'disputed'].includes(order.status)) throw new ConvexError('This order cannot be resolved');
		if (args.decision === 'release') {
			const now = nowIso();
			await ctx.db.patch(args.orderId, { status: 'released', approvedAt: now, releasedAt: now });
			await recomputeSellerAmounts(ctx, args.orderId, true);
			await ctx.db.insert('auditEvents', {
				ts: now,
				action: 'marketplace.order_released_by_admin',
				detail: `Admin released ${money(order.sellerAmountKobo)} to ${order.sellerEmail} for ${order.brandName}`,
				actorEmail: ADMIN_EMAIL
			});
		} else {
			await ctx.db.patch(args.orderId, { status: 'refunded' });
			await ctx.db.insert('auditEvents', {
				ts: nowIso(),
				action: 'marketplace.order_refunded_by_admin',
				detail: `Admin marked ${order.brandName} order for refund to ${order.buyerEmail}`,
				actorEmail: ADMIN_EMAIL
			});
		}
		return { ok: true };
	}
});

export const adminMarkOrderPaid = action({
	args: { token: v.string(), orderId: v.id('orders') },
	handler: async (ctx, args): Promise<{ ok: boolean }> => {
		await actionAdmin(ctx, args.token);
		await ctx.runMutation(internal.marketplace.markOrderPaidInternal, {
			orderId: args.orderId,
			reference: 'ADMIN-MANUAL-' + Date.now()
		});
		return { ok: true };
	}
});

/* ------------------------------------------------------------------ */
/* Wallet & withdrawals                                                */
/* ------------------------------------------------------------------ */

export const requestWithdrawal = mutation({
	args: {
		token: v.string(),
		amountKobo: v.number(),
		bankName: v.string(),
		accountNumber: v.string(),
		accountName: v.string()
	},
			handler: async (ctx, args) => {
			const { user, email } = await requireUser(ctx, args.token);
			const currency = user.currency === 'USD' ? 'USD' : 'NGN';
			const ledger = await ctx.db.query('ledger').withIndex('by_user', (q) => q.eq('userEmail', email)).collect();
			let balance = 0;
			for (const entry of ledger) balance += entry.kind === 'credit' ? entry.amountKobo : -entry.amountKobo;
			const amount = Math.round(args.amountKobo);
			const minimum = currency === 'USD' ? 160_000 : 100_000;
			if (amount < minimum) throw new ConvexError(currency === 'USD' ? 'Minimum withdrawal is $1.00' : 'Minimum withdrawal is ₦1,000');
			if (amount > balance) throw new ConvexError(`Amount exceeds available balance (${money(Math.max(0, balance), currency)})`);
		if (!args.bankName.trim() || !args.accountNumber.trim() || !args.accountName.trim()) {
			throw new ConvexError('Enter bank name, account number and account name');
		}
		const createdAt = nowIso();
		const id = await ctx.db.insert('withdrawals', {
			userEmail: email,
			amountKobo: amount,
			currency,
			bankName: args.bankName.trim(),
			accountNumber: args.accountNumber.trim(),
			accountName: args.accountName.trim(),
			status: 'pending',
			createdAt
		});
		await ctx.db.insert('ledger', {
			userEmail: email,
			kind: 'debit',
			category: 'withdrawal',
			description: `Withdrawal request ${id}`,
			amountKobo: amount,
			createdAt
		});
		await ctx.db.insert('auditEvents', {
			ts: createdAt,
			action: 'marketplace.withdrawal_requested',
			detail: `${money(amount, currency)} withdrawal requested by ${email}`,
			actorEmail: email
		});
		return id;
	}
});

export const adminProcessWithdrawal = mutation({
	args: { token: v.string(), withdrawalId: v.id('withdrawals'), approve: v.boolean() },
	handler: async (ctx, args) => {
		await requireAdmin(ctx, args.token);
		const w = await ctx.db.get(args.withdrawalId);
		if (!w) throw new ConvexError('Withdrawal not found');
		if (w.status !== 'pending') throw new ConvexError('Withdrawal already processed');
		const processedAt = nowIso();
		if (args.approve) {
			await ctx.db.patch(args.withdrawalId, { status: 'paid', processedAt });
		} else {
			await ctx.db.patch(args.withdrawalId, { status: 'rejected', processedAt });
			await ctx.db.insert('ledger', {
				userEmail: w.userEmail,
				kind: 'credit',
				category: 'refund',
				description: `Reversed withdrawal ${args.withdrawalId}`,
				amountKobo: w.amountKobo,
				createdAt: processedAt
			});
		}
		await ctx.db.insert('auditEvents', {
			ts: processedAt,
			action: args.approve ? 'marketplace.withdrawal_paid' : 'marketplace.withdrawal_rejected',
			detail: `${money(w.amountKobo)} · ${w.userEmail}`,
			actorEmail: ADMIN_EMAIL
		});
		return { ok: true };
	}
});

/* ------------------------------------------------------------------ */
/* Content generation (triggered by payment / admin release)           */
/* ------------------------------------------------------------------ */

export const generateDeliverable = action({
	args: { orderId: v.id('orders') },
	handler: async (ctx, args): Promise<{ ok: boolean }> => {
		const data = await ctx.runQuery(internal.marketplace.getOrderInternal, { orderId: args.orderId });
		if (!data) throw new ConvexError('Order not found');
		const { order, brand } = data;
		const brandData = brand ? await ctx.runQuery(api.marketplace.getBrand, { brandId: brand._id }) : null;
		const uploads = brandData?.uploads ?? [];
		const deliverable = buildContentPack({
			brandName: order.brandName,
			offerTitle: order.offerTitle,
			brandDescription: brand?.description ?? '',
			websiteUrl: brand?.websiteUrl,
			youtubeUrl: brand?.youtubeUrl,
			category: brand?.category ?? 'General',
			uploads: uploads.map((u) => ({ kind: u.kind, title: u.title, description: u.description, url: u.url }))
		});
		await ctx.runMutation(internal.marketplace.saveDeliverableInternal, { orderId: args.orderId, deliverable });
		return { ok: true };
	}
});

function buildContentPack(input: {
	brandName: string;
	offerTitle: string;
	brandDescription: string;
	websiteUrl?: string;
	youtubeUrl?: string;
	category: string;
	uploads: { kind: string; title: string; description: string; url: string }[];
}) {
	const brand = input.brandName;
	const description = input.brandDescription.trim();
	const words = `${brand} ${description} ${input.category} ${input.uploads.map((u) => `${u.title} ${u.description}`).join(' ')}`
		.toLowerCase()
		.match(/[a-z]{4,}/g) ?? [];
	const stop = new Set(['that', 'this', 'with', 'your', 'from', 'have', 'will', 'they', 'their', 'what', 'when', 'into', 'about', 'more', 'than']);
	const keywords = [...new Set(words.filter((w) => !stop.has(w)))].slice(0, 8);
	const kw = keywords[0] ?? brand;
	const kw2 = keywords[1] ?? input.category.toLowerCase();
	const hooks = [
		`The truth about ${brand} that most people never hear.`,
		`Why ${brand} is the ${input.category.toLowerCase()} brand to watch this year.`,
		`3 things to know about ${brand} before you buy.`,
		`Stop scrolling. This is what ${brand} actually does.`
	];
	const captions = [
		`${brand}: ${input.offerTitle}. ${description.split(/[.\n]/)[0] || 'Built for people who want more.'}`,
		`Most people miss this about ${kw}. Here is the simple truth.`,
		`From ${brand} — why ${kw2} matters more than you think.`,
		`${input.websiteUrl ? `Learn more at ${input.websiteUrl}. ` : ''}Follow for more from ${brand}.`,
		`Ready to act? ${input.youtubeUrl ? `Watch more on YouTube: ${input.youtubeUrl}` : 'Tap the link to get started.'}`
	];
	const hashtags = [...new Set([brand.replace(/[^a-zA-Z0-9]/g, ''), ...keywords.slice(0, 5), input.category.replace(/[^a-zA-Z0-9]/g, '')].filter(Boolean))].map((h) => `#${h}`);
	const script = `VIDEO SCRIPT — ${brand} (${input.offerTitle})

[0:00–0:03] HOOK
"${hooks[0]}"

[0:03–0:10] PROBLEM
"Most people searching for ${kw} get lost in noise. ${description.split(/[.\n]/)[0] || `${brand} makes it simple.`}"

[0:10–0:20] SOLUTION
"${brand} helps you with ${kw2}. ${description || 'Clear value, built for real people.'}"

[0:20–0:27] PROOF / DETAILS
${input.uploads.length ? input.uploads.slice(0, 3).map((u, i) => `- ${u.title}${u.description ? `: ${u.description}` : ''}`).join('\n') : '- Official brand details and offers on the E-WIN Viral Studio marketplace.'}

[0:27–0:32] CALL TO ACTION
"${input.websiteUrl ? `Visit ${input.websiteUrl}` : `Follow ${brand}`} today. ${input.youtubeUrl ? `Watch more at ${input.youtubeUrl}.` : ''}"

Captions for edits:
${captions.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Hashtags: ${hashtags.join(' ')}
`;
	const title = `${brand} — ${input.offerTitle}`;
	const summary = `${hooks[0]} Promotional content pack for ${brand} generated from the brand details, links and ${input.uploads.length} uploaded item(s).`;
	const posterSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#07110C"/><stop offset="0.55" stop-color="#0B2316"/><stop offset="1" stop-color="#073B25"/></linearGradient></defs>
<rect width="1080" height="1080" fill="url(#g)"/>
<rect x="60" y="60" width="960" height="960" rx="40" fill="none" stroke="#36D65C" stroke-opacity="0.35" stroke-width="3"/>
<rect x="100" y="110" width="110" height="110" rx="28" fill="#36D65C"/>
<text x="155" y="182" font-family="Arial, sans-serif" font-weight="700" font-size="46" fill="#07110C" text-anchor="middle">EW</text>
<text x="235" y="160" font-family="Arial, sans-serif" font-weight="700" font-size="40" fill="#EAF5EE">${escapeXml(brand)}</text>
<text x="235" y="205" font-family="Arial, sans-serif" font-size="26" fill="#A7B2AA">${escapeXml(input.category.toUpperCase())}</text>
<text x="100" y="380" font-family="Arial, sans-serif" font-weight="800" font-size="72" fill="#FFFFFF">${escapeXml(wrapSvg(hooks[0], 26))}</text>
<text x="100" y="620" font-family="Arial, sans-serif" font-weight="700" font-size="44" fill="#36D65C">${escapeXml(input.offerTitle)}</text>
<text x="100" y="700" font-family="Arial, sans-serif" font-size="32" fill="#A7B2AA">${escapeXml(wrapSvg(description.slice(0, 120), 40))}</text>
<text x="100" y="930" font-family="Arial, sans-serif" font-size="30" fill="#EAF5EE">${escapeXml(input.websiteUrl ? input.websiteUrl.slice(0, 60) : 'ewinproject.org')}</text>
<rect x="100" y="960" width="260" height="10" rx="5" fill="#36D65C"/>
</svg>`;
	return { title, summary, script, captions, hashtags, posterSvg };
}

function escapeXml(text: string) {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function wrapSvg(text: string, maxChars: number) {
	const words = text.split(/\s+/);
	const lines: string[] = [];
	let line = '';
	for (const word of words) {
		if ((line + ' ' + word).trim().length > maxChars && line) {
			lines.push(line);
			line = word;
		} else {
			line = (line + ' ' + word).trim();
		}
	}
	if (line) lines.push(line);
	return lines.slice(0, 3).join('\n');
}

/* ------------------------------------------------------------------ */
/* Payment actions (Paystack when configured, test mode otherwise)     */
/* ------------------------------------------------------------------ */

async function paystackInitialize(input: {
	email: string;
	amountKobo: number;
	currency?: string;
	reference: string;
	callbackUrl: string;
	metadata: Record<string, string>;
}) {
	const secret = env('PAYSTACK_SECRET_KEY');
	const res = await fetch('https://api.paystack.co/transaction/initialize', {
		method: 'POST',
		headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({
			email: input.email,
			amount: input.amountKobo,
			currency: input.currency === 'USD' ? 'USD' : 'NGN',
			reference: input.reference,
			callback_url: input.callbackUrl,
			metadata: input.metadata
		})
	});
	const json = (await res.json()) as { status?: boolean; message?: string; data?: { authorization_url?: string; reference?: string } };
	if (!res.ok || !json.status || !json.data?.authorization_url) {
		throw new ConvexError(json.message || 'Payment could not be started');
	}
	return json.data;
}

async function paystackVerify(reference: string) {
	const secret = env('PAYSTACK_SECRET_KEY');
	const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
		headers: { Authorization: `Bearer ${secret}` }
	});
	const json = (await res.json()) as { status?: boolean; message?: string; data?: { status?: string; amount?: number } };
	if (!res.ok || !json.status || json.data?.status !== 'success') {
		throw new ConvexError(json.message || 'Payment was not successful');
	}
	return json.data;
}

export const initializeOrderPayment = action({
	args: { orderId: v.id('orders'), token: v.string() },
	handler: async (ctx, args): Promise<{ configured: boolean; authorizationUrl?: string; reference: string; amountKobo: number }> => {
		const user = await actionUser(ctx, args.token);
		const data = await ctx.runQuery(internal.marketplace.getOrderInternal, { orderId: args.orderId });
		if (!data) throw new ConvexError('Order not found');
		const order = data.order;
		if (order.buyerEmail !== user.email.toLowerCase()) throw new ConvexError('Only the client can pay for this order');
		if (order.status !== 'pending_payment') throw new ConvexError('This order is not ready for payment');
		if (!paystackConfigured()) {
			return { configured: false, reference: `TEST-ORDER-${args.orderId}-${Date.now()}`, amountKobo: order.amountKobo };
		}
		const reference = `EWIN-ORDER-${args.orderId}-${Date.now()}`;
		const origin = env('APP_URL') ?? 'https://vitalstudio.ewinproject.org';
		const currency = order.currency === 'USD' ? 'USD' : 'NGN';
		const chargeMinor = minorForCurrency(order.amountKobo, currency);
		const init = await paystackInitialize({
			email: order.buyerEmail,
			amountKobo: chargeMinor,
			currency,
			reference,
			callbackUrl: `${origin}/marketplace/order/${args.orderId}`,
			metadata: { type: 'order', orderId: args.orderId, currency }
		});
		return { configured: true, authorizationUrl: init.authorization_url, reference: init.reference ?? reference, amountKobo: chargeMinor, currency };
	}
});

export const verifyOrderPayment = action({
	args: { orderId: v.id('orders'), reference: v.string(), token: v.string() },
	handler: async (ctx, args): Promise<{ ok: boolean }> => {
		const user = await actionUser(ctx, args.token);
		const data = await ctx.runQuery(internal.marketplace.getOrderInternal, { orderId: args.orderId });
		if (!data) throw new ConvexError('Order not found');
		const order = data.order;
		if (order.buyerEmail !== user.email.toLowerCase()) throw new ConvexError('Only the client can verify this payment');
		if (paystackConfigured()) {
			const verified = await paystackVerify(args.reference);
			const expected = minorForCurrency(order.amountKobo, order.currency === 'USD' ? 'USD' : 'NGN');
			if ((verified.amount ?? 0) < expected) throw new ConvexError('Paid amount is less than the order fee');
		} else if (!args.reference.startsWith('TEST-')) {
			throw new ConvexError('Payment verification failed');
		}
		await ctx.runMutation(internal.marketplace.markOrderPaidInternal, { orderId: args.orderId, reference: args.reference });
		return { ok: true };
	}
});

	export const initializeSubscriptionPayment = action({
	args: { token: v.string(), origin: v.optional(v.string()) },
	handler: async (
		ctx,
		args
	): Promise<{ configured: boolean; authorizationUrl?: string; reference: string; amountKobo: number; currency: string }> => {
		const user = await actionUser(ctx, args.token);
		const email = user.email.trim().toLowerCase();
		if (user.role === 'client') throw new ConvexError('Client accounts join free and do not need a seller subscription.');
		const currency = user.currency === 'USD' ? 'USD' : 'NGN';
		const amount = currency === 'USD' ? SUBSCRIPTION_USD_CENTS : SUBSCRIPTION_KOBO;
		if (!paystackConfigured()) {
			return {
				configured: false,
				reference: `TEST-SUB-${email.replace(/[^a-z0-9]/g, '').slice(0, 20)}-${Date.now()}`,
				amountKobo: amount,
				currency
			};
		}
		const reference = `EWIN-SUB-${email.replace(/[^a-z0-9]/g, '').slice(0, 20)}-${Date.now()}`;
		const origin = env('APP_URL') ?? args.origin ?? 'https://vitalstudio.ewinproject.org';
		const init = await paystackInitialize({
			email,
			amountKobo: amount,
			currency,
			reference,
			callbackUrl: `${origin}/sell`,
			metadata: { type: 'subscription', email, currency }
		});
		return { configured: true, authorizationUrl: init.authorization_url, reference: init.reference ?? reference, amountKobo: amount, currency };
	}
});

export const verifySubscriptionPayment = action({
	args: { token: v.string(), reference: v.string() },
	handler: async (ctx, args): Promise<{ ok: boolean; currentPeriodEnd?: string }> => {
		const user = await actionUser(ctx, args.token);
		const email = user.email.trim().toLowerCase();
		const currency = user.currency === 'USD' ? 'USD' : 'NGN';
		const expected = currency === 'USD' ? SUBSCRIPTION_USD_CENTS : SUBSCRIPTION_KOBO;
		if (paystackConfigured()) {
			const verified = await paystackVerify(args.reference);
			if ((verified.amount ?? 0) < expected) throw new ConvexError('Paid amount is less than the monthly subscription fee');
		} else if (!args.reference.startsWith('TEST-')) {
			throw new ConvexError('Payment verification failed');
		}
		return ctx.runMutation(internal.marketplace.activateSubscriptionInternal, { email, reference: args.reference, currency });
	}
});
