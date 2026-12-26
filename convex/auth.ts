import { action } from './_generated/server';
import { v, ConvexError } from 'convex/values';
import { api } from './_generated/api';

const SALT = '4f88b5e750ac7ec0cf4722a1c5315000';
const ITERATIONS = 100000;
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

export const signup = action({
	args: {
		name: v.string(),
		email: v.string(),
		password: v.string(),
		org: v.optional(v.string()),
		accountType: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		if (args.password.length < 8) throw new ConvexError('Password must be at least 8 characters');
		const email = args.email.trim().toLowerCase();
		const existing = await ctx.runQuery(api.users.byEmail, { email });
		if (existing) throw new ConvexError('User already exists');
		const accountType = args.accountType === 'client' ? 'client' : 'creator';
		const passwordHash = await hashPassword(args.password);
		await ctx.runMutation(api.users.create, {
			name: args.name.trim(),
			email,
			role: accountType === 'client' ? 'Client' : 'Creator',
			org: args.org ?? (accountType === 'client' ? 'Client' : 'E-WIN HQ'),
			accountType,
			passwordHash
		});
		await ctx.runMutation(api.audit.log, { action: 'user.signup', detail: `New ${accountType} ${email}`, actorEmail: email });
		return { ok: true, accountType };
	}
});

export const login = action({
	args: { email: v.string(), password: v.string() },
	handler: async (ctx, args) => {
		const email = args.email.trim().toLowerCase();
		const user = await ctx.runQuery(api.users.byEmail, { email });
		if (!user || !user.passwordHash) return null;
		const hash = await hashPassword(args.password);
		if (!constantTimeEqual(hash, user.passwordHash)) return null;
		if (user.status !== 'active') return null;
		await ctx.runMutation(api.audit.log, { action: 'user.login', detail: `Login ${email}`, actorEmail: email });
		return { name: user.name, email: user.email, role: user.role, org: user.org, accountType: user.accountType ?? 'creator' };
	}
});
