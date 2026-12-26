import { browser } from '$app/env';

export type SessionUser = {
	name: string;
	email: string;
	role: string;
	org: string;
	accountType?: string;
};

export const ADMIN_EMAIL = 'omaledanjumaogale@gmail.com';

export function naira(kobo: number) {
	return '₦' + (kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
		rejected: 'Rejected'
	};
	return labels[status] ?? status;
}

export function statusClass(status: string) {
	if (['released', 'published'].includes(status)) return 'text-[#36D65C] border-[#36D65C]/40 bg-[#0B8F45]/15';
	if (['disputed', 'refunded', 'rejected'].includes(status)) return 'text-red-300 border-red-500/30 bg-red-500/10';
	if (['paid', 'delivered'].includes(status)) return 'text-yellow-300 border-yellow-500/30 bg-yellow-500/10';
	return 'text-[var(--color-muted)] border-[var(--color-line)] bg-white/5';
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

export function saveUser(user: SessionUser) {
	if (!browser) return;
	localStorage.setItem('ewin_user', JSON.stringify(user));
}

export function clearUser() {
	if (!browser) return;
	localStorage.removeItem('ewin_user');
}

export function isAdminUser(user: SessionUser | null) {
	return Boolean(user && user.email.trim().toLowerCase() === ADMIN_EMAIL);
}

export function errorMessage(err: unknown, fallback = 'Something went wrong.') {
	if (err && typeof err === 'object') {
		const e = err as { data?: unknown; message?: string };
		if (typeof e.data === 'string' && e.data) return e.data;
		if (e.message && !/server error/i.test(e.message)) return e.message;
	}
	return fallback;
}
