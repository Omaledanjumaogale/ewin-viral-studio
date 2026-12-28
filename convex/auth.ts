import { action, internalMutation, mutation, query } from './_generated/server';
import { v, ConvexError } from 'convex/values';
import { api, internal } from './_generated/api';
import { ADMIN_EMAIL, normalizeCountry, normalizeEmail, normalizeRole, currencyForCountry, publicUser, userForToken } from './lib/auth';

const SALT = '4f88b5e750ac7ec0cf4722a1c5315000';
const ITERATIONS = 100000;
const SESSION_DAYS = 30;
const encoder = new TextEncoder();

async function hashPassword(password: string): Promise<string> {
	const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
	const bits = await crypto.subtle.deriveBits(
		{ name: 'PBKDF2', salt: hexToBytes(SALT), iterations: ITERATIONS, hash: 'SHA-256' },
		key,
		256
	);
	return bytesToHex(bits);
}

function hexToBytes(hex: string): Uint8Array {
	const bytes = new Uint8Array(hex.length / 2);
	for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	return bytes;
}

function bytesToHex(buffer: ArrayBuffer): string {
	return Array.from(new Uint8Array(buffer))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

function constantTimeEqual(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}

function newToken(): string {
	const bytes = new Uint8Array(32);
	crypto.getRandomValues(bytes);
	return bytesToHex(bytes.buffer);
}

export const createSessionInternal = internalMutation({
	args: { userId: v.id('users'), token: v.string(), expiresAt: v.number() },
	handler: async (ctx, args) => {
		await ctx.db.insert('sessions', {
			userId: args.userId,
			token: args.token,
			createdAt: new Date().toISOString(),
			expiresAt: args.expiresAt
		});
	}
});

export const deleteSessionInternal = internalMutation({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const session = await ctx.db
			.query('sessions')
			.withIndex('by_token', (q) => q.eq('token', args.token))
			.unique();
		if (session) await ctx.db.delete(session._id);
	}
});

export const signup = action({
	args: {
		name: v.string(),
		email: v.string(),
		password: v.string(),
		org: v.optional(v.string()),
		accountType: v.optional(v.string()),
		country: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const name = args.name.trim();
		const email = normalizeEmail(args.email);
		if (name.length < 2) throw new ConvexError('Enter your full name.');
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ConvexError('Enter a valid email address.');
		if (args.password.length < 8) throw new ConvexError('Password must be at least 8 characters.');
		const existing = await ctx.runQuery(api.users.byEmailInternal, { email });
		if (existing) throw new ConvexError('An account with this email already exists. Sign in instead.');
		const accountType =
			args.accountType === 'client' ? 'client' : args.accountType === 'staff' ? 'staff' : 'creator';
		const role = normalizeRole(accountType, email);
		const org =
			args.org?.trim() ||
			(accountType === 'client' ? 'Client' : accountType === 'staff' ? 'E-WIN HQ' : 'E-WIN Creator');
		const status = accountType === 'staff' ? 'pending' : 'active';
		const country = normalizeCountry(args.country);
		const currency = currencyForCountry(country);
		const passwordHash = await hashPassword(args.password);
		const userId = await ctx.runMutation(internal.users.createInternal, {
			name,
			email,
			role,
			org,
			accountType,
			passwordHash,
			status,
			country,
			currency
		});
		await ctx.runMutation(api.audit.log, { action: 'user.signup', detail: `New ${role} ${email}`, actorEmail: email });
		const user = await ctx.runQuery(api.users.byIdInternal, { id: userId });
		if (accountType === 'staff') {
			return { token: null, user: publicUser(user!), pending: true };
		}
		const token = newToken();
		const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
		await ctx.runMutation(internal.auth.createSessionInternal, { userId, token, expiresAt });
		return { token, user: publicUser(user!) };
	}
});

export const login = action({
	args: { email: v.string(), password: v.string() },
	handler: async (ctx, args) => {
		const email = normalizeEmail(args.email);
		const user = await ctx.runQuery(api.users.byEmailInternal, { email });
		if (!user || !user.passwordHash) throw new ConvexError('Invalid email or password.');
		const hash = await hashPassword(args.password);
		if (!constantTimeEqual(hash, user.passwordHash)) throw new ConvexError('Invalid email or password.');
		if (user.status !== 'active') throw new ConvexError('This account is disabled. Contact the administrator.');
		const token = newToken();
		const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
		await ctx.runMutation(internal.auth.createSessionInternal, { userId: user._id, token, expiresAt });
		await ctx.runMutation(api.audit.log, { action: 'user.login', detail: `Login ${email}`, actorEmail: email });
		return { token, user: publicUser(user) };
	}
});

export const me = query({
	args: { token: v.optional(v.string()) },
	handler: async (ctx, args) => {
		const user = await userForToken(ctx, args.token);
		return user ? publicUser(user) : null;
	}
});

export const isAdminToken = query({
	args: { token: v.optional(v.string()) },
	handler: async (ctx, args) => {
		try {
			const { requireAdmin } = await import('./lib/auth');
			await requireAdmin(ctx, args.token);
			return true;
		} catch {
			return false;
		}
	}
});

export const createStaff = action({
	args: {
		token: v.string(),
		name: v.string(),
		email: v.string(),
		password: v.string(),
		org: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const isAdmin = await ctx.runQuery(api.auth.isAdminToken, { token: args.token });
		if (!isAdmin) throw new ConvexError('Only the super admin can create staff accounts.');
		const name = args.name.trim();
		const email = normalizeEmail(args.email);
		if (name.length < 2) throw new ConvexError('Enter the staff member full name.');
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ConvexError('Enter a valid email address.');
		if (args.password.length < 8) throw new ConvexError('Password must be at least 8 characters.');
		const existing = await ctx.runQuery(api.users.byEmailInternal, { email });
		if (existing) throw new ConvexError('An account with this email already exists.');
		const passwordHash = await hashPassword(args.password);
		const userId = await ctx.runMutation(internal.users.createInternal, {
			name,
			email,
			role: 'staff',
			org: args.org?.trim() || 'E-WIN HQ',
			accountType: 'staff',
			passwordHash,
			status: 'active'
		});
		await ctx.runMutation(api.audit.log, { action: 'staff.create', detail: `Created staff ${email}`, actorEmail: email });
		const user = await ctx.runQuery(api.users.byIdInternal, { id: userId });
		return { ok: true, user: publicUser(user!) };
	}
});

export const logout = mutation({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const session = await ctx.db
			.query('sessions')
			.withIndex('by_token', (q) => q.eq('token', args.token))
			.unique();
		if (session) await ctx.db.delete(session._id);
		return { ok: true };
	}
});

// One-time bootstrap for the super admin. Safe to call again: it ensures the
// configured super admin account exists with the expected role and password.
export const seedSuperAdmin = mutation({
	args: { passwordHash: v.string() },
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query('users')
			.withIndex('by_email', (q) => q.eq('email', ADMIN_EMAIL))
			.unique();
		if (existing) {
			await ctx.db.patch(existing._id, {
				role: 'super_admin',
				accountType: 'creator',
				status: 'active',
				passwordHash: args.passwordHash
			});
			return { ok: true, created: false };
		}
		await ctx.db.insert('users', {
			name: 'E-WIN Super Admin',
			email: ADMIN_EMAIL,
			role: 'super_admin',
			org: 'E-WIN HQ',
			accountType: 'creator',
			status: 'active',
			passwordHash: args.passwordHash,
			createdAt: new Date().toISOString().slice(0, 10)
		});
		return { ok: true, created: true };
	}
});
