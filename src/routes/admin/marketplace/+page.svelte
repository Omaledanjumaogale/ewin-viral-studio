<script lang="ts">
	import { onMount } from 'svelte';
	import { useQuery, useMutation, useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { naira, statusLabel, statusClass, errorMessage } from '#lib/marketplace';

	const api = anyApi;
	const data = useQuery(api.marketplace.adminData, {});
	const myBrands = useQuery(api.marketplace.myBrands, { email: 'omaledanjumaogale@gmail.com' });

	const adminActivateSubscription = useMutation(api.marketplace.adminActivateSubscription);
	const adminProcessWithdrawal = useMutation(api.marketplace.adminProcessWithdrawal);
	const adminResolveOrder = useMutation(api.marketplace.adminResolveOrder);
	const adminMarkOrderPaid = useAction(api.marketplace.adminMarkOrderPaid);
	const createBrand = useMutation(api.marketplace.createBrand);
	const addBrandUpload = useMutation(api.marketplace.addBrandUpload);
	const createOffer = useMutation(api.marketplace.createOffer);

	let error = $state('');
	let notice = $state('');
	let busy = $state(false);
	let subEmail = $state('');

	let brandForm = $state({ name: '', description: '', websiteUrl: '', youtubeUrl: '', category: '' });
	let uploadForm = $state({ brandId: '', kind: 'youtube', title: '', url: '', description: '' });
	let offerForm = $state({ brandId: '', title: '', description: '', priceNaira: 50000, deliverableType: 'Video + poster + copy pack', approvalHours: 24 });

	onMount(() => {
		try {
			const raw = localStorage.getItem('ewin_user');
			const stored = raw ? JSON.parse(raw) : null;
			if (stored?.email?.toLowerCase() === 'omaledanjumaogale@gmail.com') subEmail = '';
		} catch {
			// ignore
		}
	});

	async function run(fn: () => Promise<unknown>, okMessage: string) {
		error = '';
		notice = '';
		busy = true;
		try {
			await fn();
			notice = okMessage;
		} catch (err) {
			error = errorMessage(err, 'Action failed.');
		} finally {
			busy = false;
		}
	}

	async function activateSub(e: SubmitEvent) {
		e.preventDefault();
		if (!subEmail.trim()) return;
		await run(() => adminActivateSubscription({ adminEmail: 'omaledanjumaogale@gmail.com', userEmail: subEmail }), `Subscription activated for ${subEmail}.`);
		subEmail = '';
	}

	async function submitBrand(e: SubmitEvent) {
		e.preventDefault();
		await run(
			() =>
				createBrand({
					ownerEmail: 'omaledanjumaogale@gmail.com',
					name: brandForm.name,
					description: brandForm.description,
					websiteUrl: brandForm.websiteUrl || undefined,
					youtubeUrl: brandForm.youtubeUrl || undefined,
					category: brandForm.category || undefined
				}),
			`Admin brand "${brandForm.name}" published.`
		);
		brandForm = { name: '', description: '', websiteUrl: '', youtubeUrl: '', category: '' };
	}

	async function submitUpload(e: SubmitEvent) {
		e.preventDefault();
		await run(
			() =>
				addBrandUpload({
					brandId: uploadForm.brandId,
					ownerEmail: 'omaledanjumaogale@gmail.com',
					kind: uploadForm.kind,
					title: uploadForm.title,
					url: uploadForm.url,
					description: uploadForm.description || undefined
				}),
			`Material "${uploadForm.title}" added.`
		);
		uploadForm = { ...uploadForm, title: '', url: '', description: '' };
	}

	async function submitOffer(e: SubmitEvent) {
		e.preventDefault();
		await run(
			() =>
				createOffer({
					brandId: offerForm.brandId,
					ownerEmail: 'omaledanjumaogale@gmail.com',
					title: offerForm.title,
					description: offerForm.description,
					priceKobo: Math.round(Number(offerForm.priceNaira) * 100),
					deliverableType: offerForm.deliverableType,
					approvalHours: Number(offerForm.approvalHours)
				}),
			`Admin offer "${offerForm.title}" published.`
		);
		offerForm = { ...offerForm, title: '', description: '' };
	}

	const stats = $derived(data.data?.stats);
	const orders = $derived(data.data?.orders ?? []);
	const withdrawals = $derived(data.data?.withdrawals ?? []);
	const subscriptions = $derived(data.data?.subscriptions ?? []);
	const adminBrandsList = $derived(myBrands.data ?? []);
</script>

<svelte:head><title>Marketplace console · E-WIN Administration</title></svelte:head>

<div class="max-w-6xl mx-auto">
	<a href="/admin" class="text-sm text-[var(--color-muted)] hover:text-[#36D65C]">← Back to administration</a>
	<h1 class="font-display text-2xl font-bold mt-3">Marketplace console</h1>
	<p class="text-sm text-[var(--color-muted)] mt-1">Orders, escrow releases, subscriptions, withdrawals and admin seller tools.</p>

	{#if error}<div role="alert" class="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
	{#if notice}<div role="status" class="mt-4 px-4 py-3 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>{/if}

	<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Released order value</div><div class="font-display text-2xl font-bold mt-2 text-gradient">{naira(stats?.grossKobo ?? 0)}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Platform commission earned</div><div class="font-display text-2xl font-bold mt-2 text-gradient">{naira(stats?.commissionKobo ?? 0)}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Active subscriptions</div><div class="font-display text-2xl font-bold mt-2 text-gradient">{stats?.activeSubscriptions ?? 0}</div><div class="text-xs text-[var(--color-muted)] mt-1">{naira(stats?.subscriptionRevenueKobo ?? 0)} monthly</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Pending withdrawals</div><div class="font-display text-2xl font-bold mt-2 text-gradient">{naira(stats?.pendingWithdrawalsKobo ?? 0)}</div></div>
	</div>

	<!-- Orders -->
	<section class="mt-8">
		<h2 class="font-display font-semibold text-lg mb-3">Orders</h2>
		{#if orders.length === 0}
			<p class="text-sm text-[var(--color-muted)]">No orders yet.</p>
		{:else}
			<div class="space-y-3">
				{#each orders as o (o._id)}
					<div class="glass rounded-2xl p-4">
						<div class="flex flex-wrap items-start justify-between gap-2">
							<div class="min-w-0">
								<div class="font-medium break-words">{o.brandName} — {o.offerTitle}</div>
								<div class="text-xs text-[var(--color-muted)] break-words">Buyer: {o.buyerEmail} · Seller: {o.sellerEmail}</div>
								<div class="text-xs text-[var(--color-muted)]">{naira(o.amountKobo)} · seller {naira(o.sellerAmountKobo)} · commission {naira(o.platformFeeKobo)} · {o.approvalHours}h window</div>
							</div>
							<span class="text-xs px-2.5 py-1 rounded-full border {statusClass(o.status)}">{statusLabel(o.status)}</span>
						</div>
						<div class="mt-3 flex flex-wrap gap-2">
							<a href="/marketplace/order/{o._id}" class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/5">Open order</a>
							{#if o.status === 'pending_payment'}
								<button type="button" disabled={busy} onclick={() => run(() => adminMarkOrderPaid({ adminEmail: 'omaledanjumaogale@gmail.com', orderId: o._id }), 'Payment marked as received. Content generation started.')} class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs disabled:opacity-60">Confirm bank payment</button>
							{:else if o.status === 'delivered' || o.status === 'disputed'}
								<button type="button" disabled={busy} onclick={() => run(() => adminResolveOrder({ adminEmail: 'omaledanjumaogale@gmail.com', orderId: o._id, decision: 'release' }), 'Funds released to the seller.')} class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs disabled:opacity-60">Release funds</button>
								<button type="button" disabled={busy} onclick={() => run(() => adminResolveOrder({ adminEmail: 'omaledanjumaogale@gmail.com', orderId: o._id, decision: 'refund' }), 'Order marked for refund.')} class="px-3 py-1.5 rounded-lg glass text-xs text-red-300 hover:bg-white/5 disabled:opacity-60">Mark refund</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Withdrawals -->
	<section class="mt-8">
		<h2 class="font-display font-semibold text-lg mb-3">Withdrawals</h2>
		{#if withdrawals.length === 0}
			<p class="text-sm text-[var(--color-muted)]">No withdrawal requests yet.</p>
		{:else}
			<div class="space-y-3">
				{#each withdrawals as w (w._id)}
					<div class="glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
						<div>
							<div class="font-medium text-sm">{naira(w.amountKobo)} · {w.userEmail}</div>
							<div class="text-xs text-[var(--color-muted)]">{w.bankName} · {w.accountName} · {w.accountNumber} · {new Date(w.createdAt).toLocaleString()}</div>
						</div>
						<div class="flex items-center gap-2">
							<span class="text-xs px-2.5 py-1 rounded-full border {statusClass(w.status === 'paid' ? 'released' : w.status)}">{statusLabel(w.status)}</span>
							{#if w.status === 'pending'}
								<button type="button" disabled={busy} onclick={() => run(() => adminProcessWithdrawal({ adminEmail: 'omaledanjumaogale@gmail.com', withdrawalId: w._id, approve: true }), 'Withdrawal marked as paid.')} class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs disabled:opacity-60">Mark paid</button>
								<button type="button" disabled={busy} onclick={() => run(() => adminProcessWithdrawal({ adminEmail: 'omaledanjumaogale@gmail.com', withdrawalId: w._id, approve: false }), 'Withdrawal rejected and funds returned.')} class="px-3 py-1.5 rounded-lg glass text-xs text-red-300 hover:bg-white/5 disabled:opacity-60">Reject</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Subscriptions -->
	<section class="mt-8 grid lg:grid-cols-2 gap-6">
		<form class="glass rounded-2xl p-5 space-y-3" onsubmit={activateSub}>
			<h2 class="font-display font-semibold">Activate a seller subscription</h2>
			<p class="text-xs text-[var(--color-muted)]">Use this when a seller pays ₦10,000 manually or by bank transfer. Activates 30 days.</p>
			<div>
				<label for="sub-email" class="text-xs text-[var(--color-muted)] mb-1 block">Seller email</label>
				<input id="sub-email" type="email" bind:value={subEmail} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
			</div>
			<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Activate 30 days</button>
		</form>
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Subscriptions</h2>
			{#if subscriptions.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No subscriptions yet.</p>
			{:else}
				<ul class="space-y-2 text-sm max-h-64 overflow-y-auto scrollbar-thin">
					{#each subscriptions as s (s._id)}
						<li class="flex flex-wrap justify-between gap-2 px-3 py-2 rounded-lg bg-white/5">
							<span class="break-all">{s.userEmail} · {naira(s.amountKobo)}</span>
							<span class="text-xs {new Date(s.currentPeriodEnd).getTime() > Date.now() && s.status === 'active' ? 'text-[#36D65C]' : 'text-[var(--color-muted)]'}">ends {new Date(s.currentPeriodEnd).toLocaleDateString()}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</section>

	<!-- Admin seller tools -->
	<section class="mt-8">
		<h2 class="font-display font-semibold text-lg mb-1">Admin seller tools</h2>
		<p class="text-sm text-[var(--color-muted)] mb-4">Admin-executed orders keep 100% of the order fee (no 25% commission).</p>
		<div class="grid lg:grid-cols-2 gap-6">
			<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitBrand}>
				<h3 class="font-display font-semibold">Create an admin brand</h3>
				<div><label for="ab-name" class="text-xs text-[var(--color-muted)] mb-1 block">Brand name</label><input id="ab-name" bind:value={brandForm.name} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
				<div><label for="ab-desc" class="text-xs text-[var(--color-muted)] mb-1 block">Description</label><textarea id="ab-desc" bind:value={brandForm.description} rows="2" required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm"></textarea></div>
				<div class="grid sm:grid-cols-2 gap-3">
					<div><label for="ab-web" class="text-xs text-[var(--color-muted)] mb-1 block">Website URL</label><input id="ab-web" type="url" bind:value={brandForm.websiteUrl} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
					<div><label for="ab-yt" class="text-xs text-[var(--color-muted)] mb-1 block">YouTube URL</label><input id="ab-yt" type="url" bind:value={brandForm.youtubeUrl} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
				</div>
				<div><label for="ab-cat" class="text-xs text-[var(--color-muted)] mb-1 block">Category</label><input id="ab-cat" bind:value={brandForm.category} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
				<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Publish admin brand</button>
			</form>

			<div class="space-y-6">
				<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitUpload}>
					<h3 class="font-display font-semibold">Add material to an admin brand</h3>
					<div>
						<label for="au-brand" class="text-xs text-[var(--color-muted)] mb-1 block">Brand</label>
						<select id="au-brand" bind:value={uploadForm.brandId} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
							<option value="">Choose a brand</option>
							{#each adminBrandsList as item (item.brand._id)}<option value={item.brand._id}>{item.brand.name}</option>{/each}
						</select>
					</div>
					<div class="grid sm:grid-cols-2 gap-3">
						<div><label for="au-kind" class="text-xs text-[var(--color-muted)] mb-1 block">Type</label>
							<select id="au-kind" bind:value={uploadForm.kind} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
								<option value="youtube">YouTube video</option><option value="link">Website / product link</option><option value="image">Image link</option><option value="video">Video link</option><option value="description">Text description</option>
							</select>
						</div>
						<div><label for="au-title" class="text-xs text-[var(--color-muted)] mb-1 block">Title</label><input id="au-title" bind:value={uploadForm.title} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
					</div>
					<div><label for="au-url" class="text-xs text-[var(--color-muted)] mb-1 block">URL or content text</label><input id="au-url" bind:value={uploadForm.url} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
					<div><label for="au-desc" class="text-xs text-[var(--color-muted)] mb-1 block">Description (optional)</label><input id="au-desc" bind:value={uploadForm.description} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
					<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Add material</button>
				</form>

				<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitOffer}>
					<h3 class="font-display font-semibold">Create an admin offer</h3>
					<div>
						<label for="ao-brand" class="text-xs text-[var(--color-muted)] mb-1 block">Brand</label>
						<select id="ao-brand" bind:value={offerForm.brandId} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
							<option value="">Choose a brand</option>
							{#each adminBrandsList as item (item.brand._id)}<option value={item.brand._id}>{item.brand.name}</option>{/each}
						</select>
					</div>
					<div><label for="ao-title" class="text-xs text-[var(--color-muted)] mb-1 block">Offer title</label><input id="ao-title" bind:value={offerForm.title} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
					<div><label for="ao-desc" class="text-xs text-[var(--color-muted)] mb-1 block">What the client gets</label><textarea id="ao-desc" bind:value={offerForm.description} rows="2" required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm"></textarea></div>
					<div class="grid sm:grid-cols-3 gap-3">
						<div><label for="ao-price" class="text-xs text-[var(--color-muted)] mb-1 block">Price in Naira</label><input id="ao-price" type="number" min="1000" step="100" bind:value={offerForm.priceNaira} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
						<div><label for="ao-type" class="text-xs text-[var(--color-muted)] mb-1 block">Deliverable</label><select id="ao-type" bind:value={offerForm.deliverableType} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm"><option>Video + poster + copy pack</option><option>Promo video script + captions</option><option>Poster + copy pack</option><option>Full campaign pack</option></select></div>
						<div><label for="ao-hours" class="text-xs text-[var(--color-muted)] mb-1 block">Approval window (h)</label><input id="ao-hours" type="number" min="1" max="24" bind:value={offerForm.approvalHours} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
					</div>
					<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Publish admin offer</button>
				</form>
			</div>
		</div>
	</section>
</div>
