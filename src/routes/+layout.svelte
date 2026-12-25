<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { setupConvex } from 'convex-svelte';
	import { hydrate } from '#lib/state.svelte';

	const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
	if (convexUrl) setupConvex(convexUrl);
	let { children } = $props();

	onMount(() => {
		try {
			if (localStorage.getItem('darkMode') === 'true') document.documentElement.classList.add('dark');
		} catch {
			// storage may be blocked; keep the default theme
		}
		hydrate();
	});

	const path = $derived(page.url.pathname);
	const isAuthPage = $derived(path.startsWith('/admin/login'));
	const isMarketing = $derived(path === '/' || path === '/guide');

	const appNav = [
		{ href: '/', label: 'Home', icon: '⌂' },
		{ href: '/studio', label: 'Workflow dashboard', icon: '◉' },
		{ href: '/guide', label: 'How to use', icon: '?' },
		{ href: '/admin', label: 'Administration', icon: '⛨' }
	];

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
		'/admin': 'Administration'
	};
	const pageTitle = $derived(pageTitles[path] ?? path.replace('/', '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));

	let menuOpen = $state(false);
</script>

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
			<div class="max-w-7xl mx-auto px-5 lg:px-8 h-16 flex items-center justify-between gap-4">
				<a href="/" class="flex items-center gap-3" aria-label="E-WIN Viral Studio home">
					<span class="h-10 w-10 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C] shadow-lg shadow-green-500/20">EW</span>
					<span>
						<span class="block font-display font-semibold leading-tight">Viral Studio</span>
						<span class="block text-[11px] text-[var(--color-muted)] leading-tight">E-WIN Creator OS</span>
					</span>
				</a>
				<nav class="hidden md:flex items-center gap-1 text-sm" aria-label="Main navigation">
					<a href="/" class="px-3 py-2 rounded-lg {path === '/' ? 'text-[#36D65C] bg-[#0B8F45]/20' : 'text-[var(--color-muted)] hover:text-[#EAF5EE]'}">Home</a>
					<a href="/guide" class="px-3 py-2 rounded-lg {path === '/guide' ? 'text-[#36D65C] bg-[#0B8F45]/20' : 'text-[var(--color-muted)] hover:text-[#EAF5EE]'}">How to use</a>
					<a href="/studio" class="px-3 py-2 rounded-lg text-[var(--color-muted)] hover:text-[#EAF5EE]">Workflow dashboard</a>
					<a href="/admin" class="px-3 py-2 rounded-lg text-[var(--color-muted)] hover:text-[#EAF5EE]">Admin</a>
				</nav>
				<div class="flex items-center gap-2">
					<a href="/studio" class="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Open workflow</a>
					<button class="md:hidden px-2 py-1.5 text-[var(--color-muted)]" aria-label="Toggle menu" onclick={() => (menuOpen = !menuOpen)}>☰</button>
				</div>
			</div>
			{#if menuOpen}
				<nav class="md:hidden px-5 pb-4 space-y-1 border-t border-[var(--color-line)]" aria-label="Mobile navigation">
					<a href="/" class="block px-3 py-2 rounded-lg text-sm text-[var(--color-muted)]" onclick={() => (menuOpen = false)}>Home</a>
					<a href="/guide" class="block px-3 py-2 rounded-lg text-sm text-[var(--color-muted)]" onclick={() => (menuOpen = false)}>How to use</a>
					<a href="/studio" class="block px-3 py-2 rounded-lg text-sm text-[#36D65C]" onclick={() => (menuOpen = false)}>Workflow dashboard</a>
					<a href="/admin" class="block px-3 py-2 rounded-lg text-sm text-[var(--color-muted)]" onclick={() => (menuOpen = false)}>Administration</a>
				</nav>
			{/if}
		</header>
		<main class="flex-1">
			{@render children()}
		</main>
		<footer class="border-t border-[var(--color-line)] bg-[#07110C]/60">
			<div class="max-w-7xl mx-auto px-5 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[var(--color-muted)]">
				<div>
					<div class="font-display font-semibold text-sm text-[#EAF5EE]">E-WIN Project · Viral Studio</div>
					<div class="mt-1">Learning &amp; Working to Earn Without Worries.</div>
				</div>
				<div class="flex flex-wrap gap-4">
					<a href="/" class="hover:text-[#36D65C]">Home</a>
					<a href="/guide" class="hover:text-[#36D65C]">How to use</a>
					<a href="/studio" class="hover:text-[#36D65C]">Workflow dashboard</a>
					<a href="/admin" class="hover:text-[#36D65C]">Administration</a>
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
			<nav class="px-3 space-y-1" aria-label="Main navigation">
				{#each appNav as item}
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
			<div class="px-5 pt-6 pb-2 text-[11px] uppercase tracking-widest text-[var(--color-muted)]">One-screen workflow</div>
			<nav class="flex-1 px-3 space-y-1 overflow-y-auto scrollbar-thin" aria-label="Workflow sections">
				{#each workflowSections as sec}
					<a href="/studio#{sec.id}" class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5">
						<span class="font-mono text-[11px] text-[#36D65C] w-5">{sec.n}</span>
						<span>{sec.label}</span>
					</a>
				{/each}
			</nav>
			<div class="p-4 m-3 rounded-xl glass text-xs text-[var(--color-muted)]">
				<div class="font-medium text-[#EAF5EE] mb-1">Local-first workspace</div>
				<div>Files stay in this browser. Sample records are replaced by your real data.</div>
			</div>
		</aside>

		<div class="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between px-4 py-3 bg-[#07110C]/85 backdrop-blur-xl border-b border-[var(--color-line)]">
			<a href="/" class="flex items-center gap-2">
				<span class="h-8 w-8 rounded-lg bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C]">EW</span>
				<span class="font-display font-semibold">Viral Studio</span>
			</a>
			<button class="text-[var(--color-muted)] px-2 py-1" aria-label="Toggle navigation" onclick={() => (menuOpen = !menuOpen)}>☰</button>
		</div>

		{#if menuOpen}
			<button class="lg:hidden fixed inset-0 z-30 bg-black/60" aria-label="Close navigation" onclick={() => (menuOpen = false)}></button>
			<div class="lg:hidden fixed top-0 left-0 z-40 w-72 h-full bg-[#07110C] border-r border-[var(--color-line)] p-4 overflow-y-auto">
				<div class="flex items-center justify-between mb-4">
					<span class="font-display font-semibold">Menu</span>
					<button class="text-[var(--color-muted)] px-2" aria-label="Close navigation" onclick={() => (menuOpen = false)}>✕</button>
				</div>
				<nav class="space-y-1" aria-label="Mobile main navigation">
					{#each appNav as item}
						<a href={item.href} class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5" onclick={() => (menuOpen = false)}>
							<span class="w-5 text-center">{item.icon}</span><span>{item.label}</span>
						</a>
					{/each}
				</nav>
				<div class="px-3 pt-5 pb-2 text-[11px] uppercase tracking-widest text-[var(--color-muted)]">Workflow sections</div>
				<nav class="space-y-1" aria-label="Mobile workflow sections">
					{#each workflowSections as sec}
						<a href="/studio#{sec.id}" class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5" onclick={() => (menuOpen = false)}>
							<span class="font-mono text-[11px] text-[#36D65C] w-5">{sec.n}</span><span>{sec.label}</span>
						</a>
					{/each}
				</nav>
			</div>
		{/if}

		<main class="flex-1 min-w-0 lg:pt-0 pt-14">
			<header class="hidden lg:flex items-center justify-between px-8 py-4 border-b border-[var(--color-line)] bg-[#07110C]/40 backdrop-blur-xl sticky top-0 z-20">
				<div>
					<div class="text-xs text-[var(--color-muted)]">Workspace · E-WIN HQ</div>
					<div class="font-display font-semibold text-lg">{pageTitle}</div>
				</div>
				<div class="flex items-center gap-3">
					<a href="/guide" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">How to use</a>
					<a href="/studio#outputs" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Download outputs</a>
				</div>
			</header>
			<div class="p-5 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
				{@render children()}
			</div>
		</main>
	</div>
{/if}
