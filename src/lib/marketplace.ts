import { browser } from '$app/env';

export type SessionUser = {
	_id?: string;
	name: string;
	email: string;
	role: string;
	org: string;
	accountType?: string;
	status?: string;
	country?: string;
	currency?: 'NGN' | 'USD' | string;
	hubUserId?: string;
	createdAt?: string;
};

export const ADMIN_EMAIL = 'omaledanjumaogale@gmail.com';
export const SESSION_COOKIE = 'ewin_session';
export const USD_RATE_NGN = 1600;
export const NG_COUNTRIES = ['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom', 'United States', 'Canada', 'Other'];

export function currencyForCountry(country: string | undefined) {
	const value = (country ?? '').trim().toLowerCase();
	return value === 'nigeria' || value === 'ng' || value === 'nga' || value === '' ? 'NGN' : 'USD';
}

export function detectCurrency(): 'NGN' | 'USD' {
	try {
		if (typeof Intl !== 'undefined') {
			const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
			const lang = typeof navigator !== 'undefined' ? navigator.language ?? '' : '';
			if (zone === 'Africa/Lagos' || /-NG$/i.test(lang)) return 'NGN';
		}
	} catch {
		// fall through to the default
	}
	return 'USD';
}

export function naira(kobo: number) {
	return '₦' + (kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatMoney(kobo: number, currency: string | undefined) {
	if (currency === 'USD') {
		return '$' + (kobo / 100 / USD_RATE_NGN).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}
	return naira(kobo);
}

export function userCurrency(user: SessionUser | null | undefined): 'NGN' | 'USD' {
	if (user?.currency === 'USD') return 'USD';
	if (user?.currency === 'NGN') return 'NGN';
	return detectCurrency();
}

export function toKobo(amount: number, currency: string | undefined) {
	return Math.round(currency === 'USD' ? amount * USD_RATE_NGN * 100 : amount * 100);
}

export function currencySymbol(currency: string | undefined) {
	return currency === 'USD' ? '$' : '₦';
}

export function statusLabel(status: string) {
	const labels: Record<string, string> = {
		mou_pending: 'Waiting for both signatures',
		pending_payment: 'Awaiting payment',
		paid: 'Paid — generating content',
		delivered: 'Delivered — waiting for client approval',
		released: 'Approved — funds released',
		disputed: 'Rejected — awaiting admin review',
		refunded: 'Refunded by admin',
		draft: 'Draft',
		published: 'Published',
		pending: 'Pending',
		paidout: 'Paid out',
		rejected: 'Rejected',
		active: 'Active',
		disabled: 'Disabled',
		suspended: 'Suspended'
	};
	return labels[status] ?? status;
}

export function statusClass(status: string) {
	if (['released', 'published', 'active'].includes(status)) return 'text-[#36D65C] border-[#36D65C]/40 bg-[#0B8F45]/15';
	if (['disputed', 'refunded', 'rejected', 'disabled', 'suspended'].includes(status)) return 'text-red-300 border-red-500/30 bg-red-500/10';
	if (['paid', 'delivered'].includes(status)) return 'text-yellow-300 border-yellow-500/30 bg-yellow-500/10';
	return 'text-[var(--color-muted)] border-[var(--color-line)] bg-white/5';
}

export function roleLabel(role: string) {
	if (role === 'super_admin') return 'Super admin';
	if (role === 'staff') return 'E-WIN staff';
	if (role === 'client') return 'Client';
	return 'Creator / business';
}

export function readUser(): SessionUser | null {
	if (!browser) return null;
	try {
		const raw = localStorage.getItem('ewin_user');
		return raw ? (JSON.parse(raw) as SessionUser) : null;
	} catch {
		return null;
	}
}

export function readToken(): string {
	if (!browser) return '';
	try {
		const stored = localStorage.getItem('ewin_token');
		if (stored) return stored;
		const match = document.cookie.match(new RegExp('(?:^|; )' + SESSION_COOKIE + '=([^;]*)'));
		return match ? decodeURIComponent(match[1]) : '';
	} catch {
		return '';
	}
}

export function saveSession(token: string, user: SessionUser) {
	if (!browser) return;
	localStorage.setItem('ewin_token', token);
	localStorage.setItem('ewin_user', JSON.stringify(user));
	const secure = window.location.protocol === 'https:' ? '; Secure' : '';
	document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${30 * 24 * 60 * 60}; SameSite=Lax${secure}`;
}

export function saveUser(user: SessionUser) {
	if (!browser) return;
	localStorage.setItem('ewin_user', JSON.stringify(user));
}

export function clearSession() {
	if (!browser) return;
	localStorage.removeItem('ewin_token');
	localStorage.removeItem('ewin_user');
	document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function isAdminUser(user: SessionUser | null) {
	return Boolean(
		user &&
			(user.role === 'super_admin' || user.email.trim().toLowerCase() === ADMIN_EMAIL)
	);
}

export function isStaffUser(user: SessionUser | null) {
	return Boolean(
		user &&
			(user.role === 'staff' ||
				user.role === 'super_admin' ||
				user.email.trim().toLowerCase() === ADMIN_EMAIL)
	);
}

export function isEwinWorkspaceUser(user: SessionUser | null) {
	return isStaffUser(user);
}

export function errorMessage(err: unknown, fallback = 'Something went wrong.') {
	if (err && typeof err === 'object') {
		const e = err as { data?: unknown; message?: string };
		if (typeof e.data === 'string' && e.data) return e.data;
		if (e.message && !/server error/i.test(e.message)) return e.message;
	}
	return fallback;
}
