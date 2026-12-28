<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { setupConvex } from 'convex-svelte';
	import { hydrate } from '#lib/state.svelte';
	import { clearSession } from '#lib/marketplace';
	import NotificationCenter from '#lib/components/NotificationCenter.svelte';
	import { notifier, initNotify, requestNotificationPermission, notify } from '#lib/notify.svelte';
	import { pwa, initPwa, promptInstall } from '#lib/pwa.svelte';
	import { theme, initTheme, toggleTheme } from '#lib/theme.svelte';
	import { CONVEX_URL } from '#lib/config';

	setupConvex(CONVEX_URL);
	let { children } = $props();

	onMount(() => {
		initTheme();
		initNotify();
		initPwa();
		hydrate();
	});

	afterNavigate(() => {
		menuOpen = false;
	});

	const path = $derived(page.url.pathname);
	const isAuthPage = $derived(path.startsWith('/admin/login') || path === '/login' || path === '/signup');
	const currentUser = $derived((page.data.user as { email?: string; role?: string } | null) ?? null);
	const homeLink = $derived(currentUser ? (currentUser.role === 'super_admin' ? '/admin' : currentUser.role === 'staff' ? '/studio' : '/workspace') : '/login');
	const homeLabel = $derived(currentUser ? (currentUser.role === 'super_admin' ? 'Admin console' : currentUser.role === 'staff' ? 'E-WIN workspace' : 'My workspace') : 'Sign in');
	const isMarketing = $derived(path === '/' || path === '/guide');
	const isStaffUser = $derived(currentUser?.role === 'super_admin' || currentUser?.role === 'staff');

	const appNav = [
		{ href: '/', label: 'Home', icon: '⌂' },
		{ href: '/studio', label: 'E-WIN workflow dashboard', icon: '◉' },
		{ href: '/marketplace', label: 'Marketplace', icon: '◈' },
		{ href: '/sell', label: 'Seller workspace', icon: '✦' },
		{ href: '/workspace', label: 'My workspace', icon: '◎' },
		{ href: '/settings', label: 'Settings', icon: '⚙' },
		{ href: '/guide', label: 'How to use', icon: '?' },
		{ href: '/admin', label: 'Administration', icon: '⛨' }
	];
	const visibleNav = $derived(appNav.filter((item) => {
		if (item.href === '/studio') return currentUser?.role === 'super_admin' || currentUser?.role === 'staff';
		if (item.href === '/admin') return currentUser?.role === 'super_admin';
		if (item.href === '/sell' || item.href === '/workspace' || item.href === '/settings') return Boolean(currentUser);
		return true;
	}));

	const workflowSections = [
		{ id: 'sources', n: '01', label: 'Source library' },
		{ id: 'settings', n: '02', label: 'Production settings' },
		{ id: 'run', n: '03', label: 'Run the pipeline' },
		{ id: 'outputs', n: '04', label: 'Outputs & download' },
		{ id: 'publish', n: '05', label: 'Publish & schedule' },
		{ id: 'insights', n: '06', label: 'Insights & skills' }
	];

	const pageTitles: Record<string, string> = {
		'/': 'Home',
		'/guide': 'How to use',
		'/studio': 'Production dashboard',
		'/marketplace': 'Marketplace',
		'/sell': 'Seller workspace',
		'/withdraw': 'Wallet & withdrawals',
		'/workspace': 'My workspace',
		'/settings': 'Settings',
		'/admin': 'Administration'
	};
	const pageTitle = $derived(pageTitles[path] ?? path.replace('/', '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));

	let menuOpen = $state(false);

	async function alertsClick() {
		if (notifier.permission === 'default') {
			await requestNotificationPermission();
			return;
		}
		if (notifier.permission === 'granted') {
			notify('info', 'Popup alerts are on', 'You will get a popup when a production run finishes or fails, even in another tab.');
			return;
		}
		if (notifier.permission === 'denied') {
			notify('warning', 'Popup alerts are blocked', 'Allow notifications for this site in your browser settings to get popups.', { sticky: true });
			return;
		}
		notify('info', 'Popups are not supported here', 'This browser has no system notifications. In-page popups still work.');
	}
</script>

{#snippet themeButton(extraClass = '')}
	<button
		type="button"
		class="p-2 rounded-lg glass hover:bg-white/10 text-[var(--color-muted)] hover:text-[#EAF5EE] shrink-0 {extraClass}"
		aria-label={theme.light ? 'Switch to dark theme' : 'Switch to light theme'}
		title={theme.light ? 'Switch to dark theme' : 'Switch to light theme'}
		aria-pressed={theme.light}
		onclick={toggleTheme}
	>
		{#if theme.light}
			<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
			</svg>
		{:else}
			<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<circle cx="12" cy="12" r="4" />
				<path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
			</svg>
		{/if}
	</button>
{/snippet}

{#snippet alertsButton(extraClass = '')}
	<button
		type="button"
		class="relative p-2 rounded-lg glass hover:bg-white/10 text-[var(--color-muted)] hover:text-[#EAF5EE] shrink-0 {extraClass}"
		aria-label={notifier.permission === 'granted' ? 'Popup alerts are on' : 'Turn on popup alerts'}
		title={notifier.permission === 'granted' ? 'Popup alerts are on' : 'Turn on popup alerts'}
		onclick={alertsClick}
	>
		<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
			<path d="M13.7 21a2 2 0 0 1-3.4 0" />
		</svg>
		{#if notifier.permission !== 'granted' && notifier.permission !== 'unsupported'}
			<span class="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#F59A23]" aria-hidden="true"></span>
		{/if}
	</button>
{/snippet}

{#snippet installButton(extraClass = '')}
	{#if !pwa.installed && (pwa.installAvailable || pwa.iosHint)}
		<button
			type="button"
			class="p-2 rounded-lg glass hover:bg-white/10 text-[var(--color-muted)] hover:text-[#EAF5EE] shrink-0 {extraClass}"
			aria-label="Install app"
			title="Install app"
			onclick={promptInstall}
		>
			<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
			</svg>
		</button>
	{/if}
{/snippet}

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>E-WIN Viral Studio</title>
	<meta name="description" content="E-WIN Viral Studio turns one brief or source into ready-to-download videos, posters, captions and copy packs." />
</svelte:head>

{#if isAuthPage}
	{@render children()}
{:else if isMarketing}
	<div class="min-h-screen flex flex-col">
		<header class="sticky top-0 z-40 border-b border-[var(--color-line)] bg-[#07110C]/80 backdrop-blur-xl">
			<div class="max-w-7xl mx-auto px-4 sm:px-5 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
				<a href="/" class="flex items-center gap-2.5 sm:gap-3 min-w-0" aria-label="E-WIN Viral Studio home">
					<span class="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C] shadow-lg shadow-green-500/20">EW</span>
					<span class="min-w-0">
						<span class="block font-display font-semibold leading-tight truncate">Viral Studio</span>
						<span class="block text-[11px] text-[var(--color-muted)] leading-tight truncate">E-WIN Creator OS</span>
					</span>
				</a>
				<nav class="hidden md:flex items-center gap-1 text-sm" aria-label="Main navigation">
					<a href="/" class="px-3 py-2 rounded-lg {path === '/' ? 'text-[#36D65C] bg-[#0B8F45]/20' : 'text-[var(--color-muted)] hover:text-[#EAF5EE]'}">Home</a>
					<a href="/guide" class="px-3 py-2 rounded-lg {path === '/guide' ? 'text-[#36D65C] bg-[#0B8F45]/20' : 'text-[var(--color-muted)] hover:text-[#EAF5EE]'}">How to use</a>
					<a href="/marketplace" class="px-3 py-2 rounded-lg text-[var(--color-muted)] hover:text-[#EAF5EE]">Marketplace</a>
					{#if currentUser?.role === 'super_admin' || currentUser?.role === 'staff'}
						<a href="/studio" class="px-3 py-2 rounded-lg text-[var(--color-muted)] hover:text-[#EAF5EE]">E-WIN workspace</a>
					{/if}
					{#if currentUser?.role === 'super_admin'}
						<a href="/admin" class="px-3 py-2 rounded-lg text-[var(--color-muted)] hover:text-[#EAF5EE]">Admin</a>
					{/if}
					<a href={homeLink} class="px-3 py-2 rounded-lg text-[var(--color-muted)] hover:text-[#EAF5EE]">{homeLabel}</a>
				</nav>
				<div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
					{@render themeButton()}
					{@render alertsButton()}
					{@render installButton('hidden sm:inline-flex')}
					{#if currentUser?.role === 'super_admin' || currentUser?.role === 'staff'}
						<a href="/studio" class="hidden sm:inline-flex px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Open E-WIN workspace</a>
					{/if}
					<button class="md:hidden p-2 rounded-lg glass text-[var(--color-muted)]" aria-label="Toggle menu" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>☰</button>
				</div>
			</div>
			{#if menuOpen}
				<nav class="md:hidden px-4 sm:px-5 pb-4 pt-1 space-y-1 border-t border-[var(--color-line)]" aria-label="Mobile navigation">
					<a href="/" class="block px-3 py-2.5 rounded-lg text-sm text-[var(--color-muted)]" onclick={() => (menuOpen = false)}>Home</a>
					<a href="/guide" class="block px-3 py-2.5 rounded-lg text-sm text-[var(--color-muted)]" onclick={() => (menuOpen = false)}>How to use</a>
					<a href="/marketplace" class="block px-3 py-2.5 rounded-lg text-sm text-[var(--color-muted)]" onclick={() => (menuOpen = false)}>Marketplace</a>
					{#if currentUser?.role === 'super_admin' || currentUser?.role === 'staff'}
						<a href="/studio" class="block px-3 py-2.5 rounded-lg text-sm text-[#36D65C]" onclick={() => (menuOpen = false)}>E-WIN workspace</a>
					{/if}
					{#if currentUser?.role === 'super_admin'}
						<a href="/admin" class="block px-3 py-2.5 rounded-lg text-sm text-[var(--color-muted)]" onclick={() => (menuOpen = false)}>Administration</a>
					{/if}
					<a href={homeLink} class="block px-3 py-2.5 rounded-lg text-sm text-[#36D65C]" onclick={() => (menuOpen = false)}>{homeLabel}</a>
					<div class="pt-2 flex flex-wrap gap-2">
						<button type="button" onclick={() => { menuOpen = false; toggleTheme(); }} class="px-4 py-2 rounded-xl glass text-sm text-[#EAF5EE]">{theme.light ? 'Dark theme' : 'Light theme'}</button>
						{#if !pwa.installed && (pwa.installAvailable || pwa.iosHint)}
							<button type="button" onclick={() => { menuOpen = false; void promptInstall(); }} class="px-4 py-2 rounded-xl glass text-sm text-[#EAF5EE]">Install app</button>
						{/if}
						{#if notifier.permission !== 'granted' && notifier.permission !== 'unsupported'}
							<button type="button" onclick={() => { menuOpen = false; void alertsClick(); }} class="px-4 py-2 rounded-xl glass text-sm text-[#EAF5EE]">Turn on popup alerts</button>
						{/if}
					</div>
				</nav>
			{/if}
		</header>
		<main class="flex-1">
			{@render children()}
		</main>
		<footer class="border-t border-[var(--color-line)] bg-[#07110C]/60 pb-[env(safe-area-inset-bottom)]">
			<div class="max-w-7xl mx-auto px-4 sm:px-5 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[var(--color-muted)]">
				<div>
					<div class="font-display font-semibold text-sm text-[#EAF5EE]">E-WIN Project · Viral Studio</div>
					<div class="mt-1">Learning &amp; Working to Earn Without Worries.</div>
				</div>
				<div class="flex flex-wrap gap-x-4 gap-y-2">
					<a href="/" class="hover:text-[#36D65C]">Home</a>
					<a href="/guide" class="hover:text-[#36D65C]">How to use</a>
					<a href="/marketplace" class="hover:text-[#36D65C]">Marketplace</a>
					<a href="https://ewinproject.org" target="_blank" rel="noreferrer" class="hover:text-[#36D65C]">ewinproject.org</a>
				</div>
			</div>
		</footer>
	</div>
{:else}
	<div class="min-h-screen flex text-[#EAF5EE]">
		<aside class="hidden lg:flex flex-col w-64 shrink-0 border-r border-[var(--color-line)] bg-[#07110C]/60 backdrop-blur-xl sticky top-0 h-screen">
			<a href="/" class="px-5 py-6 flex items-center gap-3">
				<span class="h-10 w-10 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C] shadow-lg shadow-green-500/20">EW</span>
				<span>
					<span class="block font-display font-semibold text-lg leading-tight">Viral Studio</span>
					<span class="block text-xs text-[var(--color-muted)]">E-WIN Creator OS</span>
				</span>
			</a>
			{#if isStaffUser}
				<div class="px-3 pb-2">
					<div class="text-[11px] uppercase tracking-widest text-[var(--color-muted)] mb-2 px-2">Workspace</div>
					<div class="flex gap-1 p-1 rounded-lg bg-white/5 border border-[var(--color-line)]">
						<a href="/studio" class="flex-1 text-center px-2 py-1.5 rounded-md text-xs font-medium transition {path.startsWith('/studio') ? 'bg-[#0B8F45]/40 text-[#36D65C]' : 'text-[var(--color-muted)] hover:text-[#EAF5EE]'}">E-WIN</a>
						<a href="/workspace" class="flex-1 text-center px-2 py-1.5 rounded-md text-xs font-medium transition {path.startsWith('/workspace') ? 'bg-[#0B8F45]/40 text-[#36D65C]' : 'text-[var(--color-muted)] hover:text-[#EAF5EE]'}">Creator</a>
					</div>
				</div>
			{/if}
			<nav class="px-3 space-y-1" aria-label="Main navigation">
				{#each visibleNav as item}
					<a
						href={item.href}
						class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all
						{path === item.href || (item.href !== '/' && path.startsWith(item.href + '/'))
							? 'bg-gradient-to-r from-[#0B8F45]/40 to-transparent text-[#36D65C] border border-[#36D65C]/30'
							: 'text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5'}"
					>
						<span class="w-5 text-center">{item.icon}</span>
						<span>{item.label}</span>
					</a>
				{/each}
			</nav>
			{#if isStaffUser}
				<div class="px-5 pt-6 pb-2 text-[11px] uppercase tracking-widest text-[var(--color-muted)]">E-WIN workflow</div>
				<nav class="flex-1 px-3 space-y-1 overflow-y-auto scrollbar-thin" aria-label="Workflow sections">
					{#each workflowSections as sec}
						<a href="/studio#{sec.id}" class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5">
							<span class="font-mono text-[11px] text-[#36D65C] w-5">{sec.n}</span>
							<span>{sec.label}</span>
						</a>
					{/each}
				</nav>
			{:else}
				<div class="flex-1"></div>
			{/if}
			{#if currentUser}
				<div class="px-3 pb-2">
					<button type="button" onclick={() => { clearSession(); window.location.href = '/'; }} class="w-full px-3 py-2 rounded-lg glass text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5 text-left">Sign out</button>
				</div>
			{/if}
			<div class="p-4 m-3 rounded-xl glass text-xs text-[var(--color-muted)]">
				<div class="font-medium text-[#EAF5EE] mb-1">Local-first workspace</div>
				<div>Files stay in this browser. Sample records are replaced by your real data.</div>
				{#if !pwa.installed && (pwa.installAvailable || pwa.iosHint)}
					<button type="button" onclick={promptInstall} class="mt-3 w-full px-3 py-1.5 rounded-lg bg-[#0B8F45]/30 border border-[#36D65C]/40 text-[#36D65C] text-xs">Install app</button>
				{/if}
				{#if notifier.permission !== 'granted' && notifier.permission !== 'unsupported'}
					<button type="button" onclick={alertsClick} class="mt-2 w-full px-3 py-1.5 rounded-lg glass text-xs text-[#EAF5EE]">Turn on popup alerts</button>
				{/if}
				<button type="button" onclick={toggleTheme} class="mt-2 w-full px-3 py-1.5 rounded-lg glass text-xs text-[#EAF5EE]">{theme.light ? 'Dark theme' : 'Light theme'}</button>
			</div>
		</aside>

		<div class="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] bg-[#07110C]/85 backdrop-blur-xl border-b border-[var(--color-line)]">
			<a href="/" class="flex items-center gap-2 min-w-0">
				<span class="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C]">EW</span>
				<span class="font-display font-semibold truncate">Viral Studio</span>
			</a>
			<div class="flex items-center gap-1.5 shrink-0">
				{@render themeButton()}
				{@render alertsButton()}
				{@render installButton()}
				<button class="p-2 rounded-lg glass text-[var(--color-muted)]" aria-label="Toggle navigation" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>☰</button>
			</div>
		</div>

		{#if menuOpen}
			<button class="lg:hidden fixed inset-0 z-40 bg-black/60" aria-label="Close navigation" onclick={() => (menuOpen = false)}></button>
			<div class="lg:hidden fixed top-0 left-0 z-50 w-[min(18rem,88vw)] h-full bg-[#07110C] border-r border-[var(--color-line)] p-4 overflow-y-auto scrollbar-thin pb-[env(safe-area-inset-bottom)] pt-[calc(1rem+env(safe-area-inset-top))]">
				<div class="flex items-center justify-between mb-4">
					<span class="font-display font-semibold">Menu</span>
					<button class="px-3 py-2 text-[var(--color-muted)]" aria-label="Close navigation" onclick={() => (menuOpen = false)}>✕</button>
				</div>
				{#if isStaffUser}
					<div class="mb-3">
						<div class="text-[11px] uppercase tracking-widest text-[var(--color-muted)] mb-2 px-2">Workspace</div>
						<div class="flex gap-1 p-1 rounded-lg bg-white/5 border border-[var(--color-line)]">
							<a href="/studio" class="flex-1 text-center px-2 py-1.5 rounded-md text-xs font-medium {path.startsWith('/studio') ? 'bg-[#0B8F45]/40 text-[#36D65C]' : 'text-[var(--color-muted)]'}" onclick={() => (menuOpen = false)}>E-WIN</a>
							<a href="/workspace" class="flex-1 text-center px-2 py-1.5 rounded-md text-xs font-medium {path.startsWith('/workspace') ? 'bg-[#0B8F45]/40 text-[#36D65C]' : 'text-[var(--color-muted)]'}" onclick={() => (menuOpen = false)}>Creator</a>
						</div>
					</div>
				{/if}
				<nav class="space-y-1" aria-label="Mobile main navigation">
					{#each visibleNav as item}
						<a href={item.href} class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5" onclick={() => (menuOpen = false)}>
							<span class="w-5 text-center">{item.icon}</span><span>{item.label}</span>
						</a>
					{/each}
				</nav>
				{#if isStaffUser}
					<div class="px-3 pt-5 pb-2 text-[11px] uppercase tracking-widest text-[var(--color-muted)]">E-WIN workflow</div>
					<nav class="space-y-1" aria-label="Mobile workflow sections">
						{#each workflowSections as sec}
							<a href="/studio#{sec.id}" class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5" onclick={() => (menuOpen = false)}>
								<span class="font-mono text-[11px] text-[#36D65C] w-5">{sec.n}</span><span>{sec.label}</span>
							</a>
						{/each}
					</nav>
				{/if}
				<div class="mt-5 space-y-2">
					{#if !pwa.installed && (pwa.installAvailable || pwa.iosHint)}
						<button type="button" onclick={() => { menuOpen = false; void promptInstall(); }} class="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Install app</button>
					{/if}
					{#if notifier.permission !== 'granted' && notifier.permission !== 'unsupported'}
						<button type="button" onclick={() => { menuOpen = false; void alertsClick(); }} class="w-full px-4 py-2.5 rounded-xl glass text-sm text-[#EAF5EE]">Turn on popup alerts</button>
					{/if}
					<button type="button" onclick={() => { toggleTheme(); }} class="w-full px-4 py-2.5 rounded-xl glass text-sm text-[#EAF5EE]">{theme.light ? 'Dark theme' : 'Light theme'}</button>
					{#if currentUser}
						<button type="button" onclick={() => { menuOpen = false; clearSession(); window.location.href = '/'; }} class="w-full px-4 py-2.5 rounded-xl glass text-sm text-red-200">Sign out</button>
					{/if}
				</div>
			</div>
		{/if}

		<main class="flex-1 min-w-0 pt-[calc(3.5rem+env(safe-area-inset-top))] lg:pt-0 pb-[env(safe-area-inset-bottom)]">
			<header class="hidden lg:flex items-center justify-between px-8 py-4 border-b border-[var(--color-line)] bg-[#07110C]/40 backdrop-blur-xl sticky top-0 z-20">
				<div>
					<div class="text-xs text-[var(--color-muted)]">Workspace · E-WIN HQ</div>
					<div class="font-display font-semibold text-lg">{pageTitle}</div>
				</div>
				<div class="flex items-center gap-2">
					{@render themeButton()}
					{@render alertsButton()}
					{@render installButton()}
					<a href="/guide" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">How to use</a>
					{#if isStaffUser}
						<a href="/studio#outputs" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Download outputs</a>
					{/if}
				</div>
			</header>
			<div class="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
				{@render children()}
			</div>
		</main>
	</div>
{/if}

<NotificationCenter />
