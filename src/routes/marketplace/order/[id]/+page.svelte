<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { useQuery, useMutation, useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { formatMoney, detectCurrency, statusLabel, statusClass, type SessionUser, errorMessage } from '#lib/marketplace';

	const api = anyApi;
	const orderId = $derived(page.params.id);
	const token = $derived(page.data.sessionToken ?? '');
	const orderData = useQuery(api.marketplace.getOrder, () => (orderId && token ? { orderId, token } : 'skip'));

	const signMou = useMutation(api.marketplace.signMou);
	const approveOrder = useMutation(api.marketplace.approveOrder);
	const rejectOrder = useMutation(api.marketplace.rejectOrder);
	const initializeOrderPayment = useAction(api.marketplace.initializeOrderPayment);
	const verifyOrderPayment = useAction(api.marketplace.verifyOrderPayment);

	const user = $derived((page.data.user as SessionUser | null) ?? null);
	let signName = $state('');
	let reason = $state('');
	let error = $state('');
	let notice = $state('');
	let busy = $state(false);

	onMount(async () => {
		const params = new URLSearchParams(window.location.search);
		const reference = params.get('reference') || params.get('trxref');
		if (reference && user && token) {
			try {
				await verifyOrderPayment({ orderId, reference, token });
				notice = 'Payment confirmed. The AI content engine is generating your content pack now.';
			} catch (err) {
				error = errorMessage(err, 'Payment verification failed.');
			}
			window.history.replaceState({}, '', window.location.pathname);
		}
	});

	const order = $derived(orderData.data?.order ?? null);
	const deliverable = $derived(orderData.data?.order?.deliverable ?? null);
	const mou = $derived(orderData.data?.mou ?? null);
	const brand = $derived(orderData.data?.brand ?? null);
	const currency = $derived(order?.currency ?? user?.currency ?? detectCurrency());
	const fmt = (kobo: number) => formatMoney(kobo, currency);
	const isBuyer = $derived(Boolean(user && order && user.email.toLowerCase() === order.buyerEmail));
	const isSeller = $derived(Boolean(user && order && user.email.toLowerCase() === order.sellerEmail));

	async function sign(role: 'buyer' | 'seller') {
		error = '';
		if (!user || !order) return;
		busy = true;
		try {
			await signMou({ orderId, token, role, name: signName });
			notice = `You signed the MOU as ${role}.`;
			signName = '';
		} catch (err) {
			error = errorMessage(err, 'Could not sign the MOU.');
		} finally {
			busy = false;
		}
	}

	async function pay() {
		error = '';
		notice = '';
		if (!user || !order) return;
		busy = true;
		try {
			const init = await initializeOrderPayment({ orderId, token });
			if (init.configured && init.authorizationUrl) {
				window.location.href = init.authorizationUrl;
				return;
			}
			await verifyOrderPayment({ orderId, reference: init.reference, token });
			notice = 'Test payment confirmed. The AI content engine is generating your content pack now.';
		} catch (err) {
			error = errorMessage(err, 'Payment could not be completed.');
		} finally {
			busy = false;
		}
	}

	async function approve() {
		error = '';
		if (!user || !order) return;
		busy = true;
		try {
			await approveOrder({ orderId, token });
			notice = 'Approved. The escrow funds have been released to the seller.';
		} catch (err) {
			error = errorMessage(err, 'Could not approve this delivery.');
		} finally {
			busy = false;
		}
	}

	async function reject() {
		error = '';
		if (!user || !order) return;
		busy = true;
		try {
			await rejectOrder({ orderId, token, reason });
			notice = 'Delivery rejected. The platform admin will review the order.';
		} catch (err) {
			error = errorMessage(err, 'Could not reject this delivery.');
		} finally {
			busy = false;
		}
	}

	function downloadText(name: string, content: string, mime: string) {
		const blob = new Blob([content], { type: mime });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = name;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 2000);
	}

	const packText = $derived.by(() => {
		const d = order?.deliverable;
		if (!d) return '';
		return `# ${deliverable.title}\n\n${deliverable.summary}\n\n## Video script\n\n${deliverable.script}\n\n## Captions\n\n${deliverable.captions.map((c: string, i: number) => `${i + 1}. ${c}`).join('\n')}\n\n## Hashtags\n\n${deliverable.hashtags.join(' ')}\n`;
	});
</script>

<svelte:head><title>Order · E-WIN Marketplace</title></svelte:head>

<div class="max-w-4xl mx-auto">
	<a href="/marketplace" class="text-sm text-[var(--color-muted)] hover:text-[#36D65C]">← Back to marketplace</a>

	{#if orderData.isLoading}
		<p class="mt-4 text-sm text-[var(--color-muted)]">Loading order…</p>
	{:else if orderData.error || !order || !mou}
		<div role="alert" class="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">This order could not be found.</div>
	{:else}
		<header class="mt-4 glass-strong rounded-2xl p-6">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="min-w-0">
					<div class="text-xs uppercase tracking-widest text-[#36D65C]">Order {order._id.slice(-6)}</div>
					<h1 class="font-display text-2xl font-bold mt-1 break-words">{order.brandName} — {order.offerTitle}</h1>
					<p class="text-sm text-[var(--color-muted)] mt-1 break-words">
						Client: {order.buyerEmail} · Seller: {order.sellerEmail}
					</p>
				</div>
				<span class="text-xs px-2.5 py-1 rounded-full border {statusClass(order.status)}">{statusLabel(order.status)}</span>
			</div>
			<div class="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
				<div class="p-3 rounded-xl bg-white/5"><div class="text-xs text-[var(--color-muted)]">Order fee</div><div class="font-semibold mt-0.5">{fmt(order.amountKobo)}</div></div>
				<div class="p-3 rounded-xl bg-white/5"><div class="text-xs text-[var(--color-muted)]">Seller payout</div><div class="font-semibold mt-0.5">{fmt(order.sellerAmountKobo)}</div></div>
				<div class="p-3 rounded-xl bg-white/5"><div class="text-xs text-[var(--color-muted)]">Platform commission</div><div class="font-semibold mt-0.5">{fmt(order.platformFeeKobo)}</div></div>
			</div>
		</header>

		{#if error}
			<div role="alert" class="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>
		{/if}
		{#if notice}
			<div role="status" class="mt-4 px-4 py-3 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
		{/if}

		<!-- MOU -->
		<section class="mt-6 glass rounded-2xl p-5">
			<h2 class="font-display font-semibold text-lg">Memorandum of Understanding</h2>
			<p class="text-sm text-[var(--color-muted)] mt-1">Both parties type their full name to sign. The signed MOU is binding on both parties.</p>
			<pre class="mt-4 p-4 rounded-xl bg-white/5 border border-[var(--color-line)] text-xs whitespace-pre-wrap break-words max-h-80 overflow-y-auto scrollbar-thin">{mou.body}</pre>
			<div class="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
				<div class="p-3 rounded-xl bg-white/5">
					<div class="text-xs text-[var(--color-muted)]">Client signature</div>
					{#if mou.buyerSignedAt}
						<div class="mt-1 text-[#36D65C] font-medium">{mou.buyerName} ✓</div>
						<div class="text-xs text-[var(--color-muted)]">{new Date(mou.buyerSignedAt).toLocaleString()}</div>
					{:else}
						<div class="mt-1 text-[var(--color-muted)]">Not signed yet</div>
					{/if}
				</div>
				<div class="p-3 rounded-xl bg-white/5">
					<div class="text-xs text-[var(--color-muted)]">Seller signature</div>
					{#if mou.sellerSignedAt}
						<div class="mt-1 text-[#36D65C] font-medium">{mou.sellerName} ✓</div>
						<div class="text-xs text-[var(--color-muted)]">{new Date(mou.sellerSignedAt).toLocaleString()}</div>
					{:else}
						<div class="mt-1 text-[var(--color-muted)]">Not signed yet</div>
					{/if}
				</div>
			</div>

			{#if (isBuyer && !mou.buyerSignedAt) || (isSeller && !mou.sellerSignedAt)}
				<div class="mt-4 flex flex-wrap gap-2 items-end">
					<div class="flex-1 min-w-[200px]">
						<label for="mou-name" class="text-xs text-[var(--color-muted)] mb-1 block">Type your full name to sign as {isBuyer ? 'client' : 'seller'}</label>
						<input id="mou-name" bind:value={signName} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
					</div>
					<button type="button" disabled={busy || signName.trim().length < 2} onclick={() => sign(isBuyer ? 'buyer' : 'seller')} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">
						Sign MOU
					</button>
				</div>
			{:else if !isBuyer && !isSeller}
				<p class="mt-3 text-xs text-[var(--color-muted)]">
					Sign in as {order.buyerEmail} or {order.sellerEmail} to sign this MOU.
					{#if !user}<a href="/login" class="underline text-[#36D65C]">Sign in</a>{/if}
				</p>
			{/if}
		</section>

		<!-- Payment -->
		{#if order.status === 'pending_payment' && isBuyer}
			<section class="mt-6 glass rounded-2xl p-5">
				<h2 class="font-display font-semibold text-lg">Pay into escrow</h2>
				<p class="text-sm text-[var(--color-muted)] mt-1">
					Both parties signed the MOU. Pay {fmt(order.amountKobo)} into escrow. The money is released to the seller only after you approve the content.
				</p>
				<button type="button" disabled={busy} onclick={pay} class="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">
					{busy ? 'Starting payment…' : `Pay ${fmt(order.amountKobo)}`}
				</button>
				<p class="text-xs text-[var(--color-muted)] mt-2">Secure payment by Paystack. If Paystack is not configured, a clearly labelled test payment is used.</p>
			</section>
		{:else if order.status === 'pending_payment'}
			<p class="mt-4 text-sm text-[var(--color-muted)]">Waiting for the client to pay into escrow.</p>
		{:else if order.status === 'paid'}
			<section class="mt-6 glass rounded-2xl p-5">
				<h2 class="font-display font-semibold text-lg">AI content engine is working</h2>
				<p class="text-sm text-[var(--color-muted)] mt-1">The engine is reading the brand's details, website, YouTube links and uploaded material to generate the content pack. This page updates automatically.</p>
			</section>
		{/if}

		<!-- Deliverable -->
		{#if deliverable}
			<section class="mt-6 glass-strong rounded-2xl p-5">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div>
						<h2 class="font-display font-semibold text-lg">Generated content pack</h2>
						<p class="text-sm text-[var(--color-muted)] mt-1">{deliverable.title}</p>
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" onclick={() => downloadText('poster.svg', deliverable.posterSvg, 'image/svg+xml')} class="px-3 py-2 rounded-lg glass text-xs hover:bg-white/5">Download poster</button>
						<button type="button" onclick={() => downloadText('content-pack.md', packText, 'text/markdown')} class="px-3 py-2 rounded-lg glass text-xs hover:bg-white/5">Download copy pack</button>
					</div>
				</div>
				<p class="text-sm text-[var(--color-muted)] mt-3">{deliverable.summary}</p>

				<div class="mt-5 grid lg:grid-cols-2 gap-4">
					<div class="rounded-xl overflow-hidden border border-[var(--color-line)] bg-black/20">
						{@html deliverable.posterSvg}
					</div>
					<div class="space-y-4">
						<div>
							<h3 class="text-xs uppercase tracking-widest text-[var(--color-muted)] mb-2">Video script</h3>
							<pre class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)] text-xs whitespace-pre-wrap break-words max-h-64 overflow-y-auto scrollbar-thin">{deliverable.script}</pre>
						</div>
						<div>
							<h3 class="text-xs uppercase tracking-widest text-[var(--color-muted)] mb-2">Captions</h3>
							<ul class="space-y-1.5 text-xs">
								{#each deliverable.captions as caption, i (i)}
									<li class="p-2.5 rounded-lg bg-white/5">{caption}</li>
								{/each}
							</ul>
						</div>
						<div class="flex flex-wrap gap-1.5">
							{#each deliverable.hashtags as tag (tag)}
								<span class="text-xs px-2 py-1 rounded-full bg-[#0B8F45]/20 text-[#36D65C] border border-[#36D65C]/30">{tag}</span>
							{/each}
						</div>
					</div>
				</div>

				{#if order.status === 'delivered' && isBuyer}
					<div class="mt-6 pt-5 border-t border-[var(--color-line)]">
						<div class="flex flex-wrap items-center justify-between gap-2 mb-3">
							<h3 class="font-display font-semibold">Review and approve this delivery</h3>
							{#if order.approvalDeadline}
								<span class="text-xs text-[var(--color-muted)]">Approval deadline: {new Date(order.approvalDeadline).toLocaleString()} ({order.approvalHours}h window)</span>
							{/if}
						</div>
						<p class="text-sm text-[var(--color-muted)] mb-3">Approve to release {fmt(order.sellerAmountKobo)} to the seller. If something is wrong, reject it and the admin will review.</p>
						<div class="flex flex-wrap gap-3 items-end">
							<button type="button" disabled={busy} onclick={approve} class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Approve and release funds</button>
							<div class="flex-1 min-w-[200px]">
								<label for="reject-reason" class="sr-only">Reason for rejection</label>
								<input id="reject-reason" bind:value={reason} placeholder="Reason (optional)" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
							</div>
							<button type="button" disabled={busy} onclick={reject} class="px-4 py-2.5 rounded-xl glass text-sm text-red-300 hover:bg-white/5 disabled:opacity-60">Reject delivery</button>
						</div>
					</div>
				{:else if order.status === 'delivered'}
					<p class="mt-4 text-sm text-[var(--color-muted)]">Waiting for the client ({order.buyerEmail}) to review and approve this content.</p>
				{:else if order.status === 'released'}
					<p class="mt-4 text-sm text-[#36D65C]">Client approved on {order.approvedAt ? new Date(order.approvedAt).toLocaleString() : ''}. Funds released: {fmt(order.sellerAmountKobo)} to the seller and {fmt(order.platformFeeKobo)} commission to the platform.</p>
				{:else if order.status === 'disputed'}
					<p class="mt-4 text-sm text-red-300">The client rejected this delivery. The platform admin will release the funds or refund the client.</p>
				{:else if order.status === 'refunded'}
					<p class="mt-4 text-sm text-red-300">The platform admin marked this order for a refund to the client.</p>
				{/if}
			</section>
		{/if}

		{#if brand}
			<p class="mt-6 text-xs text-[var(--color-muted)]">
				Brand: <a href="/marketplace/brand/{brand._id}" class="underline hover:text-[#36D65C]">{brand.name}</a>
			</p>
		{/if}
	{/if}
</div>
