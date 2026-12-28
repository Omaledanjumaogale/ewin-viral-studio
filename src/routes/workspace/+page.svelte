<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { useQuery, useMutation } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import {
		formatMoney,
		userCurrency,
		statusLabel,
		statusClass,
		roleLabel,
		clearSession,
		errorMessage,
		type SessionUser
	} from '#lib/marketplace';

	const api = anyApi;

	const user = $derived((page.data.user as SessionUser | null) ?? null);
	const token = $derived(page.data.sessionToken ?? '');
	const isAdmin = $derived(user?.role === 'super_admin');
	const currency = $derived(userCurrency(user));
	const fmt = (kobo: number) => formatMoney(kobo, currency);
	const isStaff = $derived(user?.role === 'staff' || user?.role === 'super_admin');
	const isClient = $derived(user?.role === 'client');
	const ewin = $derived((page.data as { ewin?: { available: boolean; platforms: { id: string; name: string; tagline: string; domain: string }[] } | null }).ewin ?? null);

	const orgs = useQuery(api.organizations.list, {});
	const subscription = useQuery(api.marketplace.getSubscription, () => (token ? { token } : 'skip'));
	const myBrands = useQuery(api.marketplace.myBrands, () => (token ? { token } : 'skip'));
	const myOrders = useQuery(api.marketplace.myOrders, () => (token ? { token } : 'skip'));
	const wallet = useQuery(api.marketplace.wallet, () => (token ? { token } : 'skip'));

	const createOrg = useMutation(api.organizations.create);
	const logout = useMutation(api.auth.logout);

	let newOrg = $state('');
	let error = $state('');
	let notice = $state('');
	let busy = $state(false);

	const brandsList = $derived(myBrands.data ?? []);
	const ordersList = $derived(myOrders.data ?? []);
	const subscriptionsActive = $derived(Boolean(subscription.data?.active || subscription.data?.admin));

	async function addOrg(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		if (!newOrg.trim() || !token) return;
		busy = true;
		try {
			await createOrg({ token, name: newOrg, plan: 'Team', seats: 10 });
			notice = `Organization "${newOrg}" created.`;
			newOrg = '';
		} catch (err) {
			error = errorMessage(err, 'Could not create the organization.');
		} finally {
			busy = false;
		}
	}

	function signOut() {
		if (token) {
			logout({ token }).catch(() => {
				// the local session is cleared even if the server call fails
			});
		}
		clearSession();
		window.location.href = '/';
	}
</script>

<svelte:head><title>My workspace · E-WIN Viral Studio</title></svelte:head>

{#if user}
<main class="min-h-screen p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
	<div class="flex flex-wrap items-start justify-between gap-3 mb-6">
		<div>
			<h1 class="font-display text-2xl font-bold">Welcome, {user.name}</h1>
			<p class="text-xs text-[var(--color-muted)] mt-1 break-words">{user.email} · {roleLabel(user.role)} · {user.org}</p>
			<p class="text-xs mt-2">
				{#if isAdmin}
					<span class="text-[#36D65C]">Super admin account. You can sell without a subscription and keep 100% of admin orders.</span>
				{:else if isClient}
					<span class="text-[#36D65C]">Client account — free. Browse brands, place orders, approve content and pay creators.</span>
				{:else if subscriptionsActive}
					<span class="text-[#36D65C]">Creator account — subscription active. Publish brands and offers in the seller workspace.</span>
				{:else}
					<span class="text-yellow-300">Creator account — subscribe ({currency === 'USD' ? '$10' : '₦10,000'}/month) in the seller workspace to publish brands and offers.</span>
				{/if}
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			{#if isAdmin}<a href="/admin" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Admin console</a>{/if}
			<button onclick={signOut} class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Sign out</button>
		</div>
	</div>

	{#if error}<div role="alert" class="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
	{#if notice}<div role="status" class="mb-4 px-4 py-3 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>{/if}

	<div class="grid sm:grid-cols-3 gap-4 mb-6">
		<div class="glass rounded-2xl p-5">
			<div class="text-xs text-[var(--color-muted)]">Account type</div>
			<div class="font-display text-xl font-bold mt-2">{roleLabel(user.role)}</div>
		</div>
		<div class="glass rounded-2xl p-5">
			<div class="text-xs text-[var(--color-muted)]">My brands</div>
			<div class="font-display text-xl font-bold mt-2">{brandsList.length}</div>
		</div>
		<div class="glass rounded-2xl p-5">
			<div class="text-xs text-[var(--color-muted)]">Wallet balance</div>
			<div class="font-display text-xl font-bold mt-2 text-gradient">{fmt(wallet.data?.balanceKobo ?? 0)}</div>
		</div>
	</div>

	<div class="glass rounded-2xl p-5 mb-6">
		<h2 class="font-display font-semibold mb-3">Marketplace</h2>
		<p class="text-xs text-[var(--color-muted)] mb-3">
			{#if isClient}
				Browse brands and offers. Every order is protected by escrow and the signed MOU.
			{:else}
				Browse the marketplace, publish brands and offers, and manage orders.
			{/if}
		</p>
		<div class="flex flex-wrap gap-2">
			<a href="/marketplace" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Open marketplace</a>
			{#if !isClient}
				<a href="/sell" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Seller workspace</a>
			{/if}
			<a href="/withdraw" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Wallet &amp; withdrawals</a>
			{#if isStaff}
				<a href="/studio" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">E-WIN production studio</a>
			{/if}
		</div>
	</div>


	{#if ewin}
	<div class="glass rounded-2xl p-5 mb-6" aria-label="E-WIN Project workspace knowledge">
		<div class="flex flex-wrap items-start justify-between gap-2 mb-3">
			<div>
				<h2 class="font-display font-semibold">E-WIN Project workspace</h2>
				<p class="text-xs text-[var(--color-muted)] mt-1">Read-only platform structure from the public E-WIN registry. Choose a platform to open the production studio with a prewritten content brief. No member, wallet or private Hub data is loaded.</p>
			</div>
			<span class="text-[0.7rem] px-2 py-0.5 rounded-full border border-[var(--color-line)] text-[var(--color-muted)]">Restricted to E-WIN staff</span>
		</div>
		{#if !ewin.available}
			<p class="text-sm text-yellow-300">E-WIN knowledge is not reachable right now. The production studio still works with your own brief.</p>
		{:else}
			<div class="grid sm:grid-cols-2 gap-2">
				{#each ewin.platforms as p (p.id)}
					<a href="/studio?ewinPlatform={encodeURIComponent(p.id)}" class="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-transparent hover:border-[#36D65C]/30">
						<span class="font-semibold text-sm">{p.name}</span>
						<span class="block text-xs text-[var(--color-muted)] mt-0.5 break-words">{p.tagline || p.domain}</span>
					</a>
				{/each}
			</div>
		{/if}
	</div>
	{/if}

	<div class="grid lg:grid-cols-2 gap-6">
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">My marketplace orders</h2>
			{#if ordersList.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No orders yet. {isClient ? 'Order an offer from the marketplace.' : 'Publish an offer to get orders.'}</p>
			{:else}
				<div class="space-y-2">
					{#each ordersList as o (o._id)}
						<a href="/marketplace/order/{o._id}" class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10">
							<span class="text-sm break-words">{o.brandName} — {o.offerTitle} · {fmt(o.amountKobo)}</span>
							<span class="text-xs px-2 py-0.5 rounded-full border {statusClass(o.status)}">{statusLabel(o.status)}</span>
						</a>
					{/each}
				</div>
			{/if}
		</div>

		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">My brands</h2>
			{#if brandsList.length === 0}
				<p class="text-sm text-[var(--color-muted)]">
					No brands yet.
					{#if isClient}Client accounts can order from brands. Switch to a creator account to sell.{:else}Create a brand in the seller workspace.{/if}
				</p>
			{:else}
				<ul class="space-y-2 text-sm">
					{#each brandsList as item (item.brand._id)}
						<li class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/5">
							<a href="/marketplace/brand/{item.brand._id}" class="break-words hover:text-[#36D65C]">{item.brand.name}</a>
							<span class="text-xs px-2 py-0.5 rounded-full border {statusClass(item.brand.status ?? 'draft')}">{statusLabel(item.brand.status ?? 'draft')}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>

	<div class="mt-6 glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Organizations</h2>
		<ul class="space-y-2 text-sm mb-4">
			{#each orgs.data ?? [] as o (o._id)}
				<li class="px-3 py-2 rounded-lg bg-white/5">{o.name} · {o.plan} · {o.seats} seats</li>
			{:else}
				<li class="text-sm text-[var(--color-muted)]">No organizations yet.</li>
			{/each}
		</ul>
		<form onsubmit={addOrg} class="flex flex-wrap gap-2">
			<label for="new-org" class="sr-only">New organization</label>
			<input id="new-org" bind:value={newOrg} placeholder="New organization" class="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
			<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Add</button>
		</form>
	</div>
</main>
{/if}
