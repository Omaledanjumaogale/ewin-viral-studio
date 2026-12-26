<script lang="ts">
	import { onMount } from 'svelte';
	import { useQuery, useMutation } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { naira, statusLabel, statusClass } from '#lib/marketplace';
	const api = anyApi;

	let user = $state<{ name: string; email: string; role: string; org: string; accountType?: string } | null>(null);
	let newBrand = $state('');
	let newOrg = $state('');

	onMount(() => {
		try {
			const raw = localStorage.getItem('ewin_user');
			if (raw) user = JSON.parse(raw);
			else window.location.href = '/login';
		} catch {
			window.location.href = '/login';
		}
	});

	const orgs = useQuery(api.organizations.list, {});
	const brands = useQuery(api.brands.list, {});
	const subscription = useQuery(api.marketplace.getSubscription, () => (user?.email ? { email: user.email } : 'skip'));
	const myOrders = useQuery(api.marketplace.myOrders, () => (user?.email ? { email: user.email } : 'skip'));
	const createOrg = useMutation(api.organizations.create);
	const createBrand = useMutation(api.brands.create);

	async function addOrg(e: SubmitEvent) {
		e.preventDefault();
		if (!newOrg.trim()) return;
		await createOrg({ name: newOrg, plan: 'Team', seats: 10 });
		newOrg = '';
	}
	async function addBrand(e: SubmitEvent) {
		e.preventDefault();
		if (!newBrand.trim()) return;
		await createBrand({ name: newBrand, orgName: user?.org });
		newBrand = '';
	}
	function signOut() {
		localStorage.removeItem('ewin_user');
		window.location.href = '/';
	}
</script>

<svelte:head><title>Workspace · E-WIN Viral Studio</title></svelte:head>

{#if user}
<main class="min-h-screen p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
	<div class="flex items-center justify-between mb-6">
		<div>
			<h1 class="font-display text-2xl font-bold">Welcome, {user.name}</h1>
			<p class="text-xs text-[var(--color-muted)]">{user.email} · {user.role} · {user.org}</p>
			<p class="text-xs text-[var(--color-muted)] mt-1 capitalize">{
				user.accountType === 'client' || user.role === 'Client' ? 'Client account — free' : subscription.data?.active ? 'Creator account — subscription active' : 'Creator account — subscribe to sell in the marketplace'
			}</p>
		</div>
		<button onclick={signOut} class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Sign out</button>
	</div>

	<div class="grid lg:grid-cols-2 gap-6">
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Organizations</h2>
			<ul class="space-y-2 text-sm mb-4">
				{#each orgs.data ?? [] as o (o._id)}
					<li class="px-3 py-2 rounded-lg bg-white/5">{o.name} · {o.plan} · {o.seats} seats</li>
				{/each}
			</ul>
			<form onsubmit={addOrg} class="flex gap-2">
				<input bind:value={newOrg} placeholder="New organization" class="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
				<button type="submit" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Add</button>
			</form>
		</div>
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Brands</h2>
			<ul class="space-y-2 text-sm mb-4">
				{#each brands.data ?? [] as b (b._id)}
					<li class="px-3 py-2 rounded-lg bg-white/5">{b.name}</li>
				{/each}
			</ul>
			<form onsubmit={addBrand} class="flex gap-2">
				<input bind:value={newBrand} placeholder="New brand" class="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
				<button type="submit" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Add</button>
			</form>
		</div>
	</div>

	<div class="mt-6 glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Marketplace</h2>
		<p class="text-xs text-[var(--color-muted)] mb-3">Browse brands and offers. Creators publish brands, upload material and earn from orders.</p>
		<div class="flex flex-wrap gap-2">
			<a href="/marketplace" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Open marketplace</a>
			<a href="/sell" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Seller workspace</a>
			<a href="/withdraw" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Wallet</a>
		</div>
	</div>

	<div class="mt-6 glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">My marketplace orders</h2>
		{#if (myOrders.data ?? []).length === 0}
			<p class="text-sm text-[var(--color-muted)]">No orders yet. Order an offer from the marketplace or publish an offer to get orders.</p>
		{:else}
			<div class="space-y-2">
				{#each myOrders.data ?? [] as o (o._id)}
					<a href="/marketplace/order/{o._id}" class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10">
						<span class="text-sm break-words">{o.brandName} — {o.offerTitle} · {naira(o.amountKobo)}</span>
						<span class="text-xs px-2 py-0.5 rounded-full border {statusClass(o.status)}">{statusLabel(o.status)}</span>
					</a>
				{/each}
			</div>
		{/if}
	</div>

	<div class="mt-6 glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Go to production</h2>
		<a href="/studio" class="inline-flex px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Open workflow dashboard</a>
	</div>
</main>
{/if}