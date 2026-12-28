<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { useQuery, useMutation } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { formatMoney, detectCurrency, statusLabel, type SessionUser, errorMessage } from '#lib/marketplace';

	const api = anyApi;
	const brandId = $derived(page.params.id);
	const brand = useQuery(api.marketplace.getBrand, () => (brandId ? { brandId } : 'skip'));
	const createOrder = useMutation(api.marketplace.createOrder);
	const brandData = $derived(brand.data);

	const user = $derived((page.data.user as SessionUser | null) ?? null);
	const token = $derived(page.data.sessionToken ?? '');
	const currency = $derived(user?.currency ?? detectCurrency());
	const fmt = (kobo: number) => formatMoney(kobo, currency);
	let error = $state('');
	let working = $state('');

	async function order(offer: any) {
		error = '';
		if (!user) {
			error = 'Sign in or create a free client account to place an order.';
			return;
		}
		working = offer._id;
		try {
			const orderId = await createOrder({ offerId: offer._id, token });
			await goto(`/marketplace/order/${orderId}`);
		} catch (err) {
			error = errorMessage(err, 'Could not create the order.');
		} finally {
			working = '';
		}
	}
</script>

<svelte:head><title>Brand · E-WIN Marketplace</title></svelte:head>

<div class="max-w-5xl mx-auto">
	<a href="/marketplace" class="text-sm text-[var(--color-muted)] hover:text-[#36D65C]">← Back to marketplace</a>

	{#if brand.isLoading}
		<p class="mt-4 text-sm text-[var(--color-muted)]">Loading brand…</p>
	{:else if brand.error || !brand.data}
		<div role="alert" class="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">This brand could not be found.</div>
	{:else}
		<header class="mt-4 glass-strong rounded-2xl p-6">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="min-w-0">
					<div class="text-xs uppercase tracking-widest text-[#36D65C]">{brandData!.brand.category ?? 'General'}</div>
					<h1 class="font-display text-2xl sm:text-3xl font-bold mt-1 break-words">{brandData!.brand.name}</h1>
					<p class="text-sm text-[var(--color-muted)] mt-2 max-w-2xl">{brandData!.brand.description || 'No brand description added yet.'}</p>
				</div>
				<span class="text-xs px-2.5 py-1 rounded-full border border-[var(--color-line)]">{statusLabel(brandData!.brand.status ?? 'draft')}</span>
			</div>
			<div class="mt-4 flex flex-wrap gap-2 text-xs">
				{#if brandData!.brand.websiteUrl}
					<a href={brandData!.brand.websiteUrl} target="_blank" rel="noreferrer" class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)] hover:text-[#36D65C]">Website ↗</a>
				{/if}
				{#if brandData!.brand.youtubeUrl}
					<a href={brandData!.brand.youtubeUrl} target="_blank" rel="noreferrer" class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)] hover:text-[#36D65C]">YouTube ↗</a>
				{/if}
				{#if brandData!.seller}
					<span class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)]">Seller: {brandData!.seller.name}</span>
				{/if}
			</div>
		</header>

		{#if error}
			<div role="alert" class="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
				{error}
				{#if !user}<a href="/login" class="underline ml-1 text-[#36D65C]">Sign in</a> or <a href="/signup" class="underline text-[#36D65C]">create a free account</a>.{/if}
			</div>
		{/if}

		<section class="mt-6">
			<h2 class="font-display font-semibold text-lg mb-3">Offers</h2>
			{#if brandData!.offers.filter((o: any) => o.status === 'published').length === 0}
				<p class="text-sm text-[var(--color-muted)]">This brand has no published offers yet.</p>
			{:else}
				<div class="grid md:grid-cols-2 gap-4">
					{#each brandData!.offers.filter((o: any) => o.status === 'published') as offer (offer._id)}
						<article class="glass rounded-2xl p-5 flex flex-col">
							<h3 class="font-display font-semibold">{offer.title}</h3>
							<p class="text-sm text-[var(--color-muted)] mt-1 flex-1">{offer.description}</p>
							<div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
								<span class="px-2 py-0.5 rounded-full border border-[var(--color-line)]">{offer.deliverableType}</span>
								<span>{offer.approvalHours}h client approval window</span>
							</div>
							<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
								<span class="text-lg font-semibold text-[#36D65C]">{fmt(offer.priceKobo)}</span>
								{#if user && user.email.toLowerCase() === brandData!.brand.ownerEmail?.toLowerCase()}
									<span class="text-xs text-[var(--color-muted)]">Your offer</span>
								{:else}
									<button
										type="button"
										disabled={working === offer._id}
										onclick={() => order(offer)}
										class="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60"
									>{working === offer._id ? 'Creating order…' : user ? 'Order this offer' : 'Sign in to order'}</button>
								{/if}
							</div>
						</article>
					{/each}
				</div>
			{/if}
		</section>

		<section class="mt-8">
			<h2 class="font-display font-semibold text-lg mb-3">Brand material uploaded by the seller</h2>
			{#if brandData!.uploads.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No extra material uploaded yet. The content engine uses the brand details and links above.</p>
			{:else}
				<ul class="grid md:grid-cols-2 gap-3">
					{#each brandData!.uploads as upload (upload._id)}
						<li class="glass rounded-xl p-4">
							<div class="flex flex-wrap items-center gap-2 mb-1">
								<span class="text-[11px] uppercase tracking-widest text-[#36D65C]">{upload.kind}</span>
								<span class="text-xs text-[var(--color-muted)] truncate">{upload.url}</span>
							</div>
							<div class="font-medium text-sm break-words">{upload.title}</div>
							{#if upload.description}<p class="text-xs text-[var(--color-muted)] mt-1">{upload.description}</p>{/if}
							{#if upload.url}
								<a href={upload.url} target="_blank" rel="noreferrer" class="inline-flex mt-2 text-xs text-[#36D65C] hover:underline">Open material ↗</a>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="mt-8 glass rounded-2xl p-5 text-sm text-[var(--color-muted)]">
			<h2 class="font-display font-semibold text-[#EAF5EE] mb-2">How ordering works</h2>
			<ol class="list-decimal pl-5 space-y-1">
				<li>Place the order. An MOU is generated automatically for this order.</li>
				<li>Both parties type their names to sign the MOU.</li>
				<li>The client pays the offer fee into escrow.</li>
				<li>The AI content engine generates the content pack from the brand's details and uploads.</li>
				<li>The client reviews the content inside the 1–24 hour approval window and approves it.</li>
				<li>The funds release to the seller, or the client rejects the content and the admin resolves it.</li>
			</ol>
		</section>
	{/if}
</div>
