import { notify } from './notify.svelte';

type InstallPromptEvent = Event & {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export const pwa = $state({
	installAvailable: false,
	installed: false,
	iosHint: false,
	updateReady: false,
	online: true,
	swActive: false,
	installDismissed: false
});

let deferredPrompt: InstallPromptEvent | null = null;
let initialized = false;
let acceptedUpdate = false;
const INSTALL_KEY = 'installPromptDismissed';

function isStandalone() {
	if (typeof window === 'undefined') return false;
	const standaloneMatch = window.matchMedia('(display-mode: standalone)').matches;
	const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
	return standaloneMatch || iosStandalone;
}

export function initPwa() {
	if (typeof window === 'undefined' || initialized) return;
	initialized = true;
	pwa.online = navigator.onLine;
	pwa.installed = isStandalone();
	try {
		pwa.installDismissed = localStorage.getItem(INSTALL_KEY) === 'true';
	} catch {
		pwa.installDismissed = false;
	}

	const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
	pwa.iosHint = isIOS && !pwa.installed;

	window.addEventListener('online', () => {
		pwa.online = true;
		notify('success', 'Back online', 'You can upload files and run the pipeline again.');
	});
	window.addEventListener('offline', () => {
		pwa.online = false;
		notify('warning', 'You are offline', 'Saved pages stay open. Uploads and production runs need a connection.', { sticky: true });
	});

	window.addEventListener('beforeinstallprompt', (event) => {
		event.preventDefault();
		deferredPrompt = event as InstallPromptEvent;
		pwa.installAvailable = true;
	});
	window.addEventListener('appinstalled', () => {
		pwa.installed = true;
		pwa.installAvailable = false;
		deferredPrompt = null;
		notify('success', 'App installed', 'E-WIN Viral Studio now opens from your home screen or app list.');
	});

	if (import.meta.env.PROD && 'serviceWorker' in navigator) {
		void registerServiceWorker();
	}
}

async function registerServiceWorker() {
	try {
		const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
		pwa.swActive = true;
		const watch = (worker: ServiceWorker | null | undefined) => {
			if (!worker) return;
			worker.addEventListener('statechange', () => {
				if (worker.state === 'installed' && navigator.serviceWorker.controller) pwa.updateReady = true;
			});
		};
		if (registration.waiting && navigator.serviceWorker.controller) pwa.updateReady = true;
		watch(registration.installing);
		watch(registration.waiting);
		registration.addEventListener('updatefound', () => watch(registration.installing));
		navigator.serviceWorker.addEventListener('controllerchange', () => {
			if (acceptedUpdate) window.location.reload();
		});
		// Look for a new version every hour while the app stays open.
		setInterval(() => {
			void registration.update().catch(() => {});
		}, 60 * 60 * 1000);
	} catch {
		pwa.swActive = false;
	}
}

export function applyUpdate() {
	if (acceptedUpdate) return;
	acceptedUpdate = true;
	navigator.serviceWorker
		?.getRegistration()
		.then((registration) => {
			const waiting = registration?.waiting ?? registration?.installing;
			if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
			else window.location.reload();
		})
		.catch(() => window.location.reload());
	setTimeout(() => {
		if (acceptedUpdate) window.location.reload();
	}, 2500);
}

export async function promptInstall() {
	if (!deferredPrompt) {
		if (pwa.iosHint) {
			notify('info', 'Install on iPhone or iPad', 'Tap the Share button in Safari, then choose "Add to Home Screen".', { sticky: true });
		}
		return false;
	}
	await deferredPrompt.prompt();
	const choice = await deferredPrompt.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
	deferredPrompt = null;
	pwa.installAvailable = false;
	if (choice.outcome === 'accepted') pwa.installed = true;
	else dismissInstallPrompt();
	return choice.outcome === 'accepted';
}

export function dismissInstallPrompt() {
	pwa.installDismissed = true;
	try {
		localStorage.setItem(INSTALL_KEY, 'true');
	} catch {
		// ignore storage errors
	}
}
