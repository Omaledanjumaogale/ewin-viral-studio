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

	onMount(() => hydrate());

	const isAuthPage = $derived(page.url.pathname.startsWith('/admin/login'));

	const nav = [
		{ href: '/', label: 'Command Centre', icon: '◉' },
		{ href: '/campaigns', label: 'Campaigns', icon: '◆' },
		{ href: '/sources', label: 'Source Library', icon: '↳' },
		{ href: '/hooks', label: 'Hook Laboratory', icon: '✦' },
		{ href: '/studio', label: 'Creative Studio', icon: '✎' },
		{ href: '/assets', label: 'Asset Library', icon: '■' },
		{ href: '/publishing', label: 'Publishing', icon: '↗' },
		{ href: '/analytics', label: 'Analytics', icon: '∿' },
		{ href: '/skills', label: 'Skills & Pipelines', icon: '⚙' },
		{ href: '/admin', label: 'Administration', icon: '⛨' }
	];

	let sidebarOpen = $state(false);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>E-WIN Viral Studio</title>
</svelte:head>

{#if isAuthPage}
	{@render children()}
{:else}
	<div class="min-h-screen flex text-[#EAF5EE]">
		<aside class="hidden lg:flex flex-col w-64 shrink-0 border-r border-[var(--color-line)] bg-[#07110C]/60 backdrop-blur-xl">
			<div class="px-5 py-6 flex items-center gap-3">
				<div class="h-10 w-10 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C] shadow-lg shadow-green-500/20">EW</div>
				<div>
					<div class="font-display font-semibold text-lg leading-tight">Viral Studio</div>
					<div class="text-xs text-[var(--color-muted)]">E-WIN Creator OS</div>
				</div>
			</div>
			<nav class="flex-1 px-3 space-y-1 overflow-y-auto scrollbar-thin">
				{#each nav as item}
					<a
						href={item.href}
						class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all
						{page.url.pathname === item.href || (item.href !== '/' && page.url.pathname.startsWith(item.href + '/'))
							? 'bg-gradient-to-r from-[#0B8F45]/40 to-transparent text-[#36D65C] border border-[#36D65C]/30'
							: 'text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5'}"
					>
						<span class="w-5 text-center">{item.icon}</span>
						<span>{item.label}</span>
					</a>
				{/each}
			</nav>
			<div class="p-4 m-3 rounded-xl glass text-xs text-[var(--color-muted)]">
				<div class="font-medium text-[#EAF5EE] mb-1">Autonomy: Level 2</div>
				<div>Autonomous prep · human approval</div>
			</div>
		</aside>

		<div class="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between px-4 py-3 bg-[#07110C]/80 backdrop-blur-xl border-b border-[var(--color-line)]">
			<div class="flex items-center gap-2">
				<div class="h-8 w-8 rounded-lg bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C]">EW</div>
				<span class="font-display font-semibold">Viral Studio</span>
			</div>
			<button class="text-[var(--color-muted)] px-2 py-1" aria-label="Toggle navigation" onclick={() => (sidebarOpen = !sidebarOpen)}>☰</button>
		</div>

		{#if sidebarOpen}
			<div class="lg:hidden fixed inset-0 z-30 bg-black/60" role="presentation" onclick={() => (sidebarOpen = false)} onkeydown={(e) => { if (e.key === 'Escape') sidebarOpen = false; }}>
				<div class="w-64 h-full bg-[#07110C] border-r border-[var(--color-line)] p-4" role="presentation" onclick={(e) => e.stopPropagation()}>
					<nav class="space-y-1">
						{#each nav as item}
							<a href={item.href} class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[var(--color-muted)] hover:text-[#EAF5EE] hover:bg-white/5" onclick={() => (sidebarOpen = false)}>
								<span class="w-5 text-center">{item.icon}</span><span>{item.label}</span>
							</a>
						{/each}
					</nav>
				</div>
			</div>
		{/if}

		<main class="flex-1 min-w-0 lg:pt-0 pt-14">
			<header class="hidden lg:flex items-center justify-between px-8 py-4 border-b border-[var(--color-line)] bg-[#07110C]/40 backdrop-blur-xl sticky top-0 z-20">
				<div>
					<div class="text-xs text-[var(--color-muted)]">Workspace · E-WIN HQ</div>
					<div class="font-display font-semibold text-lg">{page.url.pathname === '/' ? 'Command Centre' : page.url.pathname.replace('/','').replace(/-/g,' ').replace(/\b\w/g, c => c.toUpperCase())}</div>
				</div>
				<div class="flex items-center gap-3">
					<a href="/assets" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Export assets</a>
					<a href="/#new-campaign" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">+ New Campaign</a>
				</div>
			</header>
			<div class="p-6 lg:p-8 max-w-[1600px] mx-auto">
				{@render children()}
			</div>
		</main>
	</div>
{/if}
