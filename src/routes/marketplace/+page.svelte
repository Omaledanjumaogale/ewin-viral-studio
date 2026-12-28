<script lang="ts">
	import { page } from '$app/state';
	import { useQuery } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { formatMoney, detectCurrency, type SessionUser } from '#lib/marketplace';

	const api = anyApi;
	const brands = useQuery(api.marketplace.listMarketplaceBrands, {});

	const user = $derived((page.data.user as SessionUser | null) ?? null);
	const currency = $derived(user?.currency ?? detectCurrency());
	const fmt = (kobo: number) => formatMoney(kobo, currency);
	let search = $state('');

	const list = $derived(
		(brands.data ?? [])
			.filter((item: any) => {
				if (!search.trim()) return true;
				const hay = `${item.brand.name} ${item.brand.description ?? ''} ${item.brand.category ?? ''} ${item.offers.map((o: any) => o.title).join(' ')}`.toLowerCase();
				return hay.includes(search.trim().toLowerCase());
			})
			.sort((a: any, b: any) => (a.brand.name > b.brand.name ? 1 : -1))
	);

	function fromPrice(offers: any[]) {
		if (!offers.length) return null;
		return Math.min(...offers.map((o) => o.priceKobo));
	}
</script>

<svelte:head><title>Marketplace · E-WIN Viral Studio</title></svelte:head>

<div class="max-w-6xl mx-auto">
	<div class="flex flex-wrap items-end justify-between gap-4 mb-6">
		<div>
			<div class="text-xs uppercase tracking-widest text-[var(--color-muted)]">E-WIN Marketplace</div>
			<h1 class="font-display text-2xl sm:text-3xl font-bold mt-1">Brands, creators and promotion offers</h1>
			<p class="text-sm text-[var(--color-muted)] mt-2 max-w-2xl">
				Clients sign up free, pick a brand or business, sign the MOU and pay through escrow. Funds release to the creator only after you approve the content.
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			{#if user}
				<a href="/workspace" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">My workspace</a>
				{#if user.role !== 'client'}<a href="/sell" class="px-4 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Seller workspace</a>{/if}
			{:else}
				<a href="/signup" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Create a free client account</a>
				<a href="/login" class="px-4 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Sign in</a>
			{/if}
		</div>
	</div>

	<div class="mb-6 max-w-md">
		<label for="marketplace-search" class="sr-only">Search brands and offers</label>
		<input
			id="marketplace-search"
			bind:value={search}
			placeholder="Search brands, categories or offers"
			class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm"
		/>
	</div>

	{#if brands.isLoading}
		<p class="text-sm text-[var(--color-muted)]">Loading the marketplace…</p>
	{:else if brands.error}
		<div role="alert" class="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">Could not load the marketplace. Try again shortly.</div>
	{:else if list.length === 0}
		<div class="glass rounded-2xl p-8 text-center">
			<h2 class="font-display text-lg font-semibold">No brands listed yet</h2>
			<p class="text-sm text-[var(--color-muted)] mt-2">Brands and offers appear here as soon as a subscribed seller publishes them.</p>
			<a href="/sell" class="inline-flex mt-4 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Become the first seller</a>
		</div>
	{:else}
		<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
			{#each list as item (item.brand._id)}
				<article class="glass rounded-2xl p-5 flex flex-col">
					<div class="flex items-start justify-between gap-2 mb-2">
						<span class="text-[11px] uppercase tracking-widest text-[#36D65C]">{item.brand.category ?? 'General'}</span>
						<span class="text-[11px] text-[var(--color-muted)]">{item.offers.length} offer{item.offers.length === 1 ? '' : 's'}</span>
					</div>
					<h2 class="font-display font-semibold text-lg break-words">{item.brand.name}</h2>
					<p class="text-sm text-[var(--color-muted)] mt-1 line-clamp-3">{item.brand.description || 'Promotional content for this brand.'}</p>
					<div class="text-xs text-[var(--color-muted)] mt-3 space-y-1">
						{#if item.brand.websiteUrl}
							<div class="truncate">Web: {item.brand.websiteUrl}</div>
						{/if}
						{#if item.brand.youtubeUrl}
							<div class="truncate">YouTube: {item.brand.youtubeUrl}</div>
						{/if}
						<div>By {item.sellerName} · {item.uploadCount} uploaded item{item.uploadCount === 1 ? '' : 's'}</div>
					</div>
					{#if fromPrice(item.offers) !== null}
						<div class="mt-4 text-sm">From <span class="font-semibold text-[#36D65C]">{fmt(fromPrice(item.offers) ?? 0)}</span></div>
					{/if}
					<a
						href="/marketplace/brand/{item.brand._id}"
						class="mt-4 inline-flex justify-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm"
					>View brand and offers</a>
				</article>
			{/each}
		</div>
	{/if}

	<div class="mt-10 glass rounded-2xl p-5 text-sm text-[var(--color-muted)]">
		<h2 class="font-display font-semibold text-[#EAF5EE] mb-2">How the win-win economy works</h2>
		<ul class="list-disc pl-5 space-y-1">
			<li>Clients sign up and use the marketplace for free.</li>
			<li>Creators and businesses pay ₦10,000 per month in Nigeria or $10 outside Nigeria to publish brands, uploads and offers.</li>
			<li>Every paid order is held in escrow until the client approves the generated content.</li>
			<li>The creator takes 75% of each order. The platform takes 25% to run the service.</li>
			<li>The admin sells through the same marketplace and keeps 100% of admin-executed orders.</li>
		</ul>
	</div>
</div>
