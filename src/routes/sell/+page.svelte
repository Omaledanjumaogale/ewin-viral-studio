<script lang="ts">
	import { useQuery, useMutation, useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { page } from '$app/state';
	import { formatMoney, toKobo, userCurrency, currencySymbol, statusLabel, statusClass, type SessionUser, errorMessage } from '#lib/marketplace';

	const api = anyApi;
	const user = $derived(page.data.user as SessionUser | null);
	const token = $derived(page.data.sessionToken ?? '');
	const email = $derived(user?.email ?? '');
	const currency = $derived(userCurrency(user));
	const fmt = (kobo: number) => formatMoney(kobo, currency);
	const symbol = $derived(currencySymbol(currency));
	const subPrice = $derived(currency === 'USD' ? '$10' : '₦10,000');
	const minPrice = $derived(currency === 'USD' ? 1 : 1000);
	const subscription = useQuery(api.marketplace.getSubscription, () => (token ? { token } : 'skip'));
	const brands = useQuery(api.marketplace.myBrands, () => (token ? { token } : 'skip'));
	const orders = useQuery(api.marketplace.myOrders, () => (token ? { token } : 'skip'));

	const createBrand = useMutation(api.marketplace.createBrand);
	const addBrandUpload = useMutation(api.marketplace.addBrandUpload);
	const createOffer = useMutation(api.marketplace.createOffer);
	const setBrandStatus = useMutation(api.marketplace.setBrandStatus);
	const signMou = useMutation(api.marketplace.signMou);
	const initializeSubscriptionPayment = useAction(api.marketplace.initializeSubscriptionPayment);
	const verifySubscriptionPayment = useAction(api.marketplace.verifySubscriptionPayment);

	let error = $state('');
	let notice = $state('');
	let busy = $state(false);

	let brandForm = $state({ name: '', description: '', websiteUrl: '', youtubeUrl: '', category: '' });
	let uploadForm = $state({ brandId: '', kind: 'link', title: '', url: '', description: '' });
	let offerForm = $state({ brandId: '', title: '', description: '', priceNaira: 25000, deliverableType: 'Video + poster + copy pack', approvalHours: 24 });
	$effect(() => {
		if (currency === 'USD' && offerForm.priceNaira === 25000) offerForm.priceNaira = 25;
	});
	let signNames = $state<Record<string, string>>({});

	const myBrandsList = $derived(brands.data ?? []);
	const sellerOrders = $derived((orders.data ?? []).filter((o: any) => o.sellerEmail === email.toLowerCase()));
	const buyerOrders = $derived((orders.data ?? []).filter((o: any) => o.buyerEmail === email.toLowerCase()));

	async function subscribe() {
		error = '';
		notice = '';
		if (!user) return;
		busy = true;
		try {
			const init = await initializeSubscriptionPayment({ token, origin: window.location.origin });
			if (init.configured && init.authorizationUrl) {
				window.location.href = init.authorizationUrl;
				return;
			}
			await verifySubscriptionPayment({ token, reference: init.reference });
			notice = 'Subscription active for 30 days. You can now create brands and offers.';
		} catch (err) {
			error = errorMessage(err, 'Subscription payment failed.');
		} finally {
			busy = false;
		}
	}

	async function submitBrand(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		notice = '';
		if (!user) return;
		busy = true;
		try {
			await createBrand({
				token,
				name: brandForm.name,
				description: brandForm.description,
				websiteUrl: brandForm.websiteUrl || undefined,
				youtubeUrl: brandForm.youtubeUrl || undefined,
				category: brandForm.category || undefined
			});
			notice = `Brand "${brandForm.name}" published on the marketplace.`;
			brandForm = { name: '', description: '', websiteUrl: '', youtubeUrl: '', category: '' };
		} catch (err) {
			error = errorMessage(err, 'Could not create the brand.');
		} finally {
			busy = false;
		}
	}

	async function submitUpload(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		notice = '';
		if (!user) return;
		busy = true;
		try {
			await addBrandUpload({
				brandId: uploadForm.brandId,
				token,
				kind: uploadForm.kind,
				title: uploadForm.title,
				url: uploadForm.url,
				description: uploadForm.description || undefined
			});
			notice = `Material "${uploadForm.title}" added to the brand.`;
			uploadForm = { brandId: uploadForm.brandId, kind: 'link', title: '', url: '', description: '' };
		} catch (err) {
			error = errorMessage(err, 'Could not add the material.');
		} finally {
			busy = false;
		}
	}

	async function submitOffer(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		notice = '';
		if (!user) return;
		busy = true;
		try {
			await createOffer({
				brandId: offerForm.brandId,
				token,
				title: offerForm.title,
				description: offerForm.description,
				priceKobo: toKobo(Number(offerForm.priceNaira), currency),
				deliverableType: offerForm.deliverableType,
				approvalHours: Number(offerForm.approvalHours)
			});
			notice = `Offer "${offerForm.title}" published at ${fmt(toKobo(Number(offerForm.priceNaira), currency))}.`;
			offerForm = { ...offerForm, title: '', description: '', priceNaira: 25000 };
		} catch (err) {
			error = errorMessage(err, 'Could not create the offer.');
		} finally {
			busy = false;
		}
	}

	function shareUrl(brand: { _id: string; hubUserId?: string; ownerId?: string }) {
		const sellerRef = brand.hubUserId || brand.ownerId || '';
		return `${window.location.origin}/marketplace/brand/${brand._id}${sellerRef ? '?seller=' + encodeURIComponent(sellerRef) : ''}`;
	}

	async function copyShareLink(brand: any) {
		error = '';
		notice = '';
		try {
			await navigator.clipboard.writeText(shareUrl(brand));
			notice = `Share link for "${brand.name}" copied. Send it to your client.`;
		} catch {
			error = 'Clipboard is blocked. Open the public page and copy the URL from the address bar.';
		}
	}

	function shareOnWhatsApp(brand: any) {
		const text = `Check out ${brand.name} on E-WIN Viral Studio and order a content pack: ${shareUrl(brand)}`;
		window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
	}

	async function togglePublish(brand: any) {
		error = '';
		notice = '';
		busy = true;
		try {
			const next = brand.status === 'published' ? 'draft' : 'published';
			await setBrandStatus({ token, brandId: brand._id, status: next });
			notice = next === 'published' ? `"${brand.name}" is published and its share link is live.` : `"${brand.name}" is unpublished. Its share link is hidden from clients.`;
		} catch (err) {
			error = errorMessage(err, 'Could not update the brand status.');
		} finally {
			busy = false;
		}
	}

	async function signOrder(orderId: string) {
		error = '';
		if (!user) return;
		const name = (signNames[orderId] ?? '').trim();
		busy = true;
		try {
			await signMou({ orderId, token, role: 'seller', name });
			notice = 'You signed the MOU as seller.';
			signNames = { ...signNames, [orderId]: '' };
		} catch (err) {
			error = errorMessage(err, 'Could not sign the MOU.');
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Seller workspace · E-WIN Marketplace</title></svelte:head>

<div class="max-w-5xl mx-auto">
	{#if !user}
		<div class="glass-strong rounded-2xl p-6 max-w-lg">
			<h1 class="font-display text-2xl font-bold">Seller workspace</h1>
			<p class="text-sm text-[var(--color-muted)] mt-2">Sign in or create an account to manage brands, uploads, offers and orders. Selling requires the {subPrice} monthly subscription.</p>
			<div class="mt-4 flex gap-2">
				<a href="/login" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Sign in</a>
				<a href="/signup" class="px-4 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Create account</a>
			</div>
		</div>
	{:else}
		<header class="flex flex-wrap items-start justify-between gap-4 mb-6">
			<div>
				<div class="text-xs uppercase tracking-widest text-[var(--color-muted)]">E-WIN Marketplace</div>
				<h1 class="font-display text-2xl font-bold mt-1">Seller workspace</h1>
				<p class="text-xs text-[var(--color-muted)] mt-1">{user.name} · {user.email}</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<a href="/withdraw" class="px-4 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Wallet &amp; withdrawals</a>
				<a href="/marketplace" class="px-4 py-2.5 rounded-xl glass text-sm hover:bg-white/5">View marketplace</a>
			</div>
		</header>

		{#if error}
			<div role="alert" class="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>
		{/if}
		{#if notice}
			<div role="status" class="mb-4 px-4 py-3 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
		{/if}

		<!-- Subscription -->
		<section class="glass rounded-2xl p-5 mb-6">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 class="font-display font-semibold text-lg">Monthly seller subscription</h2>
					<p class="text-sm text-[var(--color-muted)] mt-1">
						{subPrice} per month to publish brands, uploads and offers on the marketplace. Clients sign up free.
					</p>
					{#if subscription.data?.admin}
						<p class="text-sm text-[#36D65C] mt-2">You are the platform admin. You sell without a subscription and keep 100% of admin orders.</p>
					{:else if subscription.data?.active}
						<p class="text-sm text-[#36D65C] mt-2">Active until {new Date(subscription.data.currentPeriodEnd).toLocaleString()}</p>
					{:else}
						<p class="text-sm text-yellow-300 mt-2">No active subscription. Subscribe to start selling.</p>
					{/if}
				</div>
				{#if !subscription.data?.active}
					<button type="button" disabled={busy} onclick={subscribe} class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">
						{busy ? 'Starting…' : `Pay ${subPrice} for 30 days`}
					</button>
				{/if}
			</div>
		</section>

		{#if subscription.data?.active || subscription.data?.admin}
			<div class="grid lg:grid-cols-2 gap-6">
				<!-- Create brand -->
				<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitBrand}>
					<h2 class="font-display font-semibold">Add a brand or business</h2>
					<div>
						<label for="brand-name" class="text-xs text-[var(--color-muted)] mb-1 block">Brand / business name</label>
						<input id="brand-name" bind:value={brandForm.name} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
					<div>
						<label for="brand-desc" class="text-xs text-[var(--color-muted)] mb-1 block">Description and details</label>
						<textarea id="brand-desc" bind:value={brandForm.description} rows="3" required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm"></textarea>
					</div>
					<div class="grid sm:grid-cols-2 gap-3">
						<div>
							<label for="brand-web" class="text-xs text-[var(--color-muted)] mb-1 block">Website URL</label>
							<input id="brand-web" type="url" bind:value={brandForm.websiteUrl} placeholder="https://" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
						</div>
						<div>
							<label for="brand-yt" class="text-xs text-[var(--color-muted)] mb-1 block">YouTube URL</label>
							<input id="brand-yt" type="url" bind:value={brandForm.youtubeUrl} placeholder="https://youtube.com/…" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
						</div>
					</div>
					<div>
						<label for="brand-cat" class="text-xs text-[var(--color-muted)] mb-1 block">Category</label>
						<input id="brand-cat" bind:value={brandForm.category} placeholder="e.g. Fashion, Tech, Food, Education" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
					<button type="submit" disabled={busy} class="w-full px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Publish brand to marketplace</button>
				</form>

				<!-- Add material -->
				<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitUpload}>
					<h2 class="font-display font-semibold">Add material for the AI engine</h2>
					<p class="text-xs text-[var(--color-muted)]">Upload links to images, videos, product pages, YouTube videos or paste descriptions. The content engine uses these as the source for this brand only.</p>
					<div>
						<label for="upload-brand" class="text-xs text-[var(--color-muted)] mb-1 block">Brand</label>
						<select id="upload-brand" bind:value={uploadForm.brandId} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
							<option value="">Choose a brand</option>
							{#each myBrandsList as item (item.brand._id)}
								<option value={item.brand._id}>{item.brand.name}</option>
							{/each}
						</select>
					</div>
					<div class="grid sm:grid-cols-2 gap-3">
						<div>
							<label for="upload-kind" class="text-xs text-[var(--color-muted)] mb-1 block">Material type</label>
							<select id="upload-kind" bind:value={uploadForm.kind} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
								<option value="link">Website / product link</option>
								<option value="youtube">YouTube video</option>
								<option value="image">Image link</option>
								<option value="video">Video link</option>
								<option value="description">Text description</option>
							</select>
						</div>
						<div>
							<label for="upload-title" class="text-xs text-[var(--color-muted)] mb-1 block">Title</label>
							<input id="upload-title" bind:value={uploadForm.title} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
						</div>
					</div>
					<div>
						<label for="upload-url" class="text-xs text-[var(--color-muted)] mb-1 block">URL or content text</label>
						<input id="upload-url" bind:value={uploadForm.url} required placeholder="https://… or paste the material text" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
					<div>
						<label for="upload-desc" class="text-xs text-[var(--color-muted)] mb-1 block">Description (optional)</label>
						<input id="upload-desc" bind:value={uploadForm.description} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
					<button type="submit" disabled={busy} class="w-full px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Add material</button>
				</form>
			</div>

			<!-- Create offer -->
			<form class="glass rounded-2xl p-5 space-y-3 mt-6" onsubmit={submitOffer}>
				<h2 class="font-display font-semibold">Create a priced offer</h2>
				<div class="grid sm:grid-cols-2 gap-3">
					<div>
						<label for="offer-brand" class="text-xs text-[var(--color-muted)] mb-1 block">Brand</label>
						<select id="offer-brand" bind:value={offerForm.brandId} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
							<option value="">Choose a brand</option>
							{#each myBrandsList as item (item.brand._id)}
								<option value={item.brand._id}>{item.brand.name}</option>
							{/each}
						</select>
					</div>
					<div>
						<label for="offer-title" class="text-xs text-[var(--color-muted)] mb-1 block">Offer title</label>
						<input id="offer-title" bind:value={offerForm.title} required placeholder="e.g. 3 promo videos + poster pack" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
				</div>
				<div>
					<label for="offer-desc" class="text-xs text-[var(--color-muted)] mb-1 block">What the client gets</label>
					<textarea id="offer-desc" bind:value={offerForm.description} rows="2" required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm"></textarea>
				</div>
				<div class="grid sm:grid-cols-3 gap-3">
					<div>
						<label for="offer-price" class="text-xs text-[var(--color-muted)] mb-1 block">Price in {currency === 'USD' ? 'US Dollars' : 'Naira'} (min {symbol}{minPrice.toLocaleString()})</label>
						<input id="offer-price" type="number" min={minPrice} step={currency === 'USD' ? 1 : 100} bind:value={offerForm.priceNaira} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
					<div>
						<label for="offer-type" class="text-xs text-[var(--color-muted)] mb-1 block">Deliverable</label>
						<select id="offer-type" bind:value={offerForm.deliverableType} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
							<option>Video + poster + copy pack</option>
							<option>Promo video script + captions</option>
							<option>Poster + copy pack</option>
							<option>Full campaign pack</option>
						</select>
					</div>
					<div>
						<label for="offer-hours" class="text-xs text-[var(--color-muted)] mb-1 block">Client approval window (1–24h)</label>
						<input id="offer-hours" type="number" min="1" max="24" bind:value={offerForm.approvalHours} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
				</div>
				<p class="text-xs text-[var(--color-muted)]">You receive 75% of each order. The platform keeps 25% commission. Admin orders keep 100%.</p>
				<button type="submit" disabled={busy} class="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Publish offer</button>
			</form>
		{/if}

		<!-- My brands -->
		<section class="mt-6">
			<h2 class="font-display font-semibold text-lg mb-3">My brands</h2>
			{#if myBrandsList.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No brands yet.</p>
			{:else}
				<div class="grid md:grid-cols-2 gap-4">
					{#each myBrandsList as item (item.brand._id)}
						<div class="glass rounded-2xl p-5">
							<div class="flex items-start justify-between gap-2">
								<h3 class="font-display font-semibold break-words">{item.brand.name}</h3>
								<span class="text-[11px] px-2 py-0.5 rounded-full border {statusClass(item.brand.status ?? 'draft')}">{statusLabel(item.brand.status ?? 'draft')}</span>
							</div>
							<p class="text-xs text-[var(--color-muted)] mt-1">{item.brand.category ?? 'General'} · {item.uploads.length} material item(s)</p>
							<div class="text-[11px] text-[var(--color-muted)] mt-1 break-all">Owner: {item.brand.ownerEmail} · Account ID: {item.brand.ownerId ?? '—'} · Hub ID: {item.brand.hubUserId ?? 'Not linked'}</div>
							<ul class="mt-3 space-y-1.5 text-xs">
								{#each item.offers as offer (offer._id)}
									<li class="flex flex-wrap justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/5">
										<span class="break-words">{offer.title} · {offer.approvalHours}h</span>
										<span class="text-[#36D65C]">{fmt(offer.priceKobo)}</span>
									</li>
								{:else}
									<li class="text-[var(--color-muted)]">No offers yet.</li>
								{/each}
							</ul>
							{#if item.brand.status === 'published'}
								<p class="text-[11px] text-[var(--color-muted)] mt-2 break-all">Share URL: {shareUrl(item.brand)}</p>
							{/if}
							<div class="flex flex-wrap gap-2 mt-3">
								<a href="/marketplace/brand/{item.brand._id}" class="px-2.5 py-1.5 rounded-lg glass text-xs hover:bg-white/10">View public page ↗</a>
								{#if item.brand.status === 'published'}
									<button type="button" onclick={() => copyShareLink(item.brand)} class="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs">Copy share link</button>
									<button type="button" onclick={() => shareOnWhatsApp(item.brand)} class="px-2.5 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Share on WhatsApp</button>
								{/if}
								<button type="button" disabled={busy} onclick={() => togglePublish(item.brand)} class="px-2.5 py-1.5 rounded-lg glass text-xs hover:bg-white/10 disabled:opacity-60">{item.brand.status === 'published' ? 'Unpublish' : 'Publish'}</button>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>

		<!-- Orders -->
		<section class="mt-8">
			<h2 class="font-display font-semibold text-lg mb-3">Orders for my brands</h2>
			{#if sellerOrders.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No orders yet. Publish an offer so clients can order it.</p>
			{:else}
				<div class="space-y-3">
					{#each sellerOrders as o (o._id)}
						<div class="glass rounded-2xl p-4">
							<div class="flex flex-wrap items-start justify-between gap-2">
								<div class="min-w-0">
									<div class="font-medium break-words">{o.brandName} — {o.offerTitle}</div>
									<div class="text-xs text-[var(--color-muted)]">Client: {o.buyerEmail} · {fmt(o.amountKobo)} · seller gets {fmt(o.sellerAmountKobo)}</div>
								</div>
								<span class="text-xs px-2.5 py-1 rounded-full border {statusClass(o.status)}">{statusLabel(o.status)}</span>
							</div>
							<div class="mt-3 flex flex-wrap items-center gap-2">
								<a href="/marketplace/order/{o._id}" class="px-3 py-2 rounded-lg glass text-xs hover:bg-white/5">Open order</a>
								{#if o.status === 'mou_pending'}
									<div class="flex flex-wrap gap-2 items-center">
										<label for={'sign-' + o._id} class="sr-only">Type your name to sign MOU for order {o._id}</label>
										<input id={'sign-' + o._id} bind:value={signNames[o._id]} placeholder="Type your full name to sign as seller" class="px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs" />
										<button type="button" disabled={busy} onclick={() => signOrder(o._id)} class="px-3 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs disabled:opacity-60">Sign MOU</button>
									</div>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>

		{#if buyerOrders.length > 0}
			<section class="mt-8">
				<h2 class="font-display font-semibold text-lg mb-3">My client orders</h2>
				<div class="space-y-3">
					{#each buyerOrders as o (o._id)}
						<a href="/marketplace/order/{o._id}" class="glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 hover:bg-white/5">
							<span class="font-medium break-words">{o.brandName} — {o.offerTitle}</span>
							<span class="text-xs px-2.5 py-1 rounded-full border {statusClass(o.status)}">{statusLabel(o.status)}</span>
						</a>
					{/each}
				</div>
			</section>
		{/if}
	{/if}
</div>
