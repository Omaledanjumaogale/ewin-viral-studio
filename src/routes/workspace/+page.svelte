<script lang="ts">
	import { onMount } from 'svelte';
	import { useQuery, useMutation } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	const api = anyApi;

	let user = $state<{ name: string; email: string; role: string; org: string } | null>(null);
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
		<h2 class="font-display font-semibold mb-3">Go to production</h2>
		<a href="/studio" class="inline-flex px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Open workflow dashboard</a>
	</div>
</main>
{/if}
