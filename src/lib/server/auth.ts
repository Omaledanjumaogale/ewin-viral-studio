import { ADMIN_SESSION_SECRET } from '$app/env/private';

export const SESSION_COOKIE = 'ewin_admin_session';
export const SUPER_ADMIN_EMAIL = 'omaledanjumaogale@gmail.com';

// PBKDF2-SHA256 derived credential. The plain password is never stored in the repository.
const PASSWORD_SALT = '4f88b5e750ac7ec0cf4722a1c5315000';
const PASSWORD_HASH = 'fa90a3167c5b1b9b1bac41f451d681962da05224298401f14b927b2734cda34f';
const ITERATIONS = 100000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer) {
	return Array.from(new Uint8Array(buffer))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

function fromHex(hex: string) {
	const bytes = new Uint8Array(hex.length / 2);
	for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	return bytes;
}

function toBase64Url(bytes: Uint8Array) {
	let str = '';
	for (const b of bytes) str += String.fromCharCode(b);
	return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string) {
	const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
	const str = atob(padded);
	const bytes = new Uint8Array(str.length);
	for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
	return bytes;
}

function constantTimeEqual(a: string, b: string) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}

/**
 * The signing key comes from the Cloudflare secret `ADMIN_SESSION_SECRET`
 * (or the local `.env` file during development). No key is stored in the repository.
 */
export function isAdminAuthConfigured() {
	return typeof ADMIN_SESSION_SECRET === 'string' && ADMIN_SESSION_SECRET.length >= 16;
}

function sessionSecret() {
	return isAdminAuthConfigured() ? ADMIN_SESSION_SECRET! : null;
}

export async function verifyCredentials(email: string, password: string) {
	if (email.trim().toLowerCase() !== SUPER_ADMIN_EMAIL) return false;
	if (!password) return false;
	const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
	const bits = await crypto.subtle.deriveBits(
		{ name: 'PBKDF2', salt: fromHex(PASSWORD_SALT), iterations: ITERATIONS, hash: 'SHA-256' },
		key,
		256
	);
	return constantTimeEqual(toHex(bits), PASSWORD_HASH);
}

async function hmacKey() {
	const secret = sessionSecret();
	if (!secret) return null;
	return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function createSessionToken(email: string) {
	const key = await hmacKey();
	if (!key) throw new Error('ADMIN_SESSION_SECRET is not configured.');
	const payload = toBase64Url(encoder.encode(JSON.stringify({ email, role: 'super_admin', exp: Date.now() + SESSION_TTL_MS })));
	const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
	return `${payload}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifySessionToken(token: string | undefined) {
	if (!token) return null;
	const [payload, sig] = token.split('.');
	if (!payload || !sig) return null;
	try {
		const key = await hmacKey();
		if (!key) return null;
		const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(sig), encoder.encode(payload));
		if (!valid) return null;
		const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as { email?: string; role?: string; exp?: number };
		if (!decoded.email || !decoded.exp || decoded.exp < Date.now()) return null;
		return { email: decoded.email, role: decoded.role ?? 'super_admin' };
	} catch {
		return null;
	}
}
