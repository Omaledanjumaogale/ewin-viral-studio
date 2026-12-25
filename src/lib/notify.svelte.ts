export type NotifyKind = 'success' | 'error' | 'warning' | 'info';

export interface NotifyAction {
	label: string;
	href?: string;
	onClick?: () => void;
}

export interface AppNotification {
	id: number;
	kind: NotifyKind;
	title: string;
	message: string;
	sticky: boolean;
	action?: NotifyAction;
}

type PermissionState = NotificationPermission | 'unsupported';

export const notifier = $state({
	items: [] as AppNotification[],
	permission: 'default' as PermissionState,
	asked: false
});

let nextId = 1;
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const MAX_ITEMS = 5;
const PROMPT_KEY = 'notifyPromptDismissed';

function readPromptDismissed() {
	try {
		return localStorage.getItem(PROMPT_KEY) === 'true';
	} catch {
		return false;
	}
}

export function initNotify() {
	if (typeof window === 'undefined') return;
	if (!('Notification' in window)) {
		notifier.permission = 'unsupported';
		notifier.asked = true;
		return;
	}
	notifier.permission = Notification.permission;
	notifier.asked = readPromptDismissed();
}

export function dismissNotification(id: number) {
	const timer = timers.get(id);
	if (timer) {
		clearTimeout(timer);
		timers.delete(id);
	}
	notifier.items = notifier.items.filter((item) => item.id !== id);
}

export function dismissAllNotifications() {
	for (const timer of timers.values()) clearTimeout(timer);
	timers.clear();
	notifier.items = [];
}

function showSystemNotification(kind: NotifyKind, title: string, message: string) {
	if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
	// Show a system popup only when the tab is hidden. When the tab is visible the in-page popup is enough.
	if (typeof document !== 'undefined' && !document.hidden) return;
	const icon = kind === 'error' ? '⚠️' : kind === 'success' ? '✅' : kind === 'warning' ? '⚡' : 'ℹ️';
	try {
		const popup = new Notification(`${icon} ${title}`, {
			body: message,
			icon: '/icons/icon-192.png',
			badge: '/icons/icon-192.png',
			tag: 'ewin-alert'
		});
		popup.onclick = () => {
			window.focus();
			popup.close();
		};
	} catch {
		// Some browsers block the constructor outside a service worker; the in-page popup still shows.
	}
}

export function notify(
	kind: NotifyKind,
	title: string,
	message = '',
	options: { sticky?: boolean; action?: NotifyAction; system?: boolean; timeout?: number } = {}
) {
	const sticky = options.sticky ?? kind === 'error';
	const item: AppNotification = {
		id: nextId++,
		kind,
		title,
		message,
		sticky,
		action: options.action
	};
	notifier.items = [...notifier.items.slice(-(MAX_ITEMS - 1)), item];
	if (!sticky) {
		const ms = options.timeout ?? (kind === 'warning' ? 9000 : 6000);
		timers.set(
			item.id,
			setTimeout(() => dismissNotification(item.id), ms)
		);
	}
	if (options.system !== false) showSystemNotification(kind, title, message);
	return item.id;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
	if (typeof window === 'undefined' || !('Notification' in window)) {
		notifier.permission = 'unsupported';
		notifier.asked = true;
		return 'unsupported';
	}
	try {
		const result = await Notification.requestPermission();
		notifier.permission = result;
		notifier.asked = true;
		try {
			localStorage.setItem(PROMPT_KEY, 'true');
		} catch {
			// storage may be blocked; the prompt still closes for this visit
		}
		if (result === 'granted') {
			notify('success', 'Popup alerts are on', 'You will get a popup when a production run finishes or fails, even in another tab.');
		} else if (result === 'denied') {
			notify('warning', 'Popup alerts are blocked', 'Allow notifications for this site in your browser settings to get popups.', { sticky: true });
		} else {
			notify('info', 'Popup alerts stay off', 'You can turn them on later with the bell button.');
		}
		return result;
	} catch {
		return notifier.permission;
	}
}

export function dismissNotificationPrompt() {
	notifier.asked = true;
	try {
		localStorage.setItem(PROMPT_KEY, 'true');
	} catch {
		// ignore storage errors
	}
}
