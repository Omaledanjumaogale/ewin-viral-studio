<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { useQuery } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { store, hydrate } from '#lib/state.svelte';
	import { roleLabel, formatMoney, currencyForCountry, type SessionUser } from '#lib/marketplace';

	const api = anyApi;
	const user = $derived((page.data.user as SessionUser | null) ?? null);
	const token = $derived(page.data.sessionToken ?? '');
	const isStaff = $derived(user?.role === 'staff' || user?.role === 'super_admin');

	const contents = useQuery(api.content.listMine, () => (token ? { token } : 'skip'));
	const myBrands = useQuery(api.marketplace.myBrands, () => (token ? { token } : 'skip'));
	const myOrders = useQuery(api.marketplace.myOrders, () => (token ? { token } : 'skip'));
	const wallet = useQuery(api.marketplace.wallet, () => (token ? { token } : 'skip'));

	onMount(() => hydrate());

	const currency = $derived(user?.currency === 'USD' ? 'USD' : user?.currency === 'NGN' ? 'NGN' : currencyForCountry(user?.country ?? 'Nigeria'));
	const hubUserId = $derived(wallet.data?.hubUserId || user?.hubUserId || '');
	const linked = $derived(Boolean(hubUserId));
	const brandList = $derived(myBrands.data ?? []);
	const orderList = $derived(myOrders.data ?? []);
	const publishedBrands = $derived(brandList.filter((b: { status?: string }) => b.status === 'published').length);
	const contentCount = $derived((contents.data ?? []).length);
	const localCount = $derived(store.assets.filter((a) => !a.seed).length);
	const campaignCount = $derived(store.campaigns.filter((c) => !c.seed).length);
	const skillsUsed = $derived(store.skills.slice(0, 8));
	const balanceKobo = $derived(wallet.data?.balanceKobo ?? 0);
	const completedOrders = $derived(orderList.filter((o: { status?: string }) => o.status === 'released' || o.status === 'delivered').length);
</script>

<svelte:head><title>Skill Passport · E-WIN Viral Studio</title></svelte:head>

{#if user}
	<main class="max-w-5xl mx-auto">
		<div class="glass-strong rounded-2xl p-5 sm:p-6 mb-6">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div class="flex items-center gap-4 min-w-0">
					<div class="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#0B8F45] to-[#36D65C] text-[#07110C] font-display font-bold text-2xl flex items-center justify-center shrink-0">
						{user.name.trim().slice(0, 1).toUpperCase() || 'E'}
					</div>
					<div class="min-w-0">
						<div class="text-xs uppercase tracking-widest text-[#36D65C]">E-WIN Skill Passport</div>
						<h1 class="font-display text-2xl font-bold break-words">{user.name}</h1>
						<p class="text-sm text-[var(--color-muted)] break-all">{user.email} · {roleLabel(user.role)}</p>
					</div>
				</div>
				<span class="px-3 py-1.5 rounded-lg text-xs border {linked ? 'border-[#36D65C]/50 bg-[#0B8F45]/20 text-[#36D65C]' : 'border-yellow-500/40 bg-yellow-500/10 text-yellow-200'}">
					{linked ? 'Linked to E-WIN Hub' : 'Hub ID not linked'}
				</span>
			</div>
			<div class="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
				<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<div class="text-[var(--color-muted)]">Viral Studio user ID</div>
					<div class="font-mono mt-1 break-all">{user._id ?? '—'}</div>
				</div>
				<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<div class="text-[var(--color-muted)]">E-WIN Hub user ID</div>
					<div class="font-mono mt-1 break-all">{hubUserId || 'Not linked'}</div>
				</div>
				<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<div class="text-[var(--color-muted)]">Country / currency</div>
					<div class="mt-1">{wallet.data?.country || user.country || 'Nigeria'} · {currency === 'USD' ? 'USD ($)' : 'NGN (₦)'}</div>
				</div>
				<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<div class="text-[var(--color-muted)]">Workspace</div>
					<div class="mt-1">{isStaff ? 'E-WIN production workspace' : user.role === 'client' ? 'Client workspace' : 'Creator workspace'}</div>
				</div>
			</div>
		</div>

		<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
			<div class="glass rounded-2xl p-4"><div class="text-xs text-[var(--color-muted)]">Brands / published</div><div class="font-display text-2xl font-bold mt-1 text-gradient">{brandList.length} / {publishedBrands}</div></div>
			<div class="glass rounded-2xl p-4"><div class="text-xs text-[var(--color-muted)]">Content items</div><div class="font-display text-2xl font-bold mt-1 text-gradient">{contentCount + localCount}</div></div>
			<div class="glass rounded-2xl p-4"><div class="text-xs text-[var(--color-muted)]">Orders / completed</div><div class="font-display text-2xl font-bold mt-1 text-gradient">{orderList.length} / {completedOrders}</div></div>
			<div class="glass rounded-2xl p-4"><div class="text-xs text-[var(--color-muted)]">Wallet balance</div><div class="font-display text-2xl font-bold mt-1 text-gradient">{formatMoney(balanceKobo, currency)}</div></div>
		</div>

		<div class="grid lg:grid-cols-2 gap-6 mb-6">
			<section class="glass rounded-2xl p-5">
				<h2 class="font-display font-semibold mb-3">Workspace profile</h2>
				<dl class="space-y-2 text-sm">
					<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Organization</dt><dd>{user.org}</dd></div>
					<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Account type</dt><dd class="capitalize">{user.accountType ?? user.role}</dd></div>
					<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Account status</dt><dd class="capitalize">{user.status ?? 'active'}</dd></div>
					<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Campaigns in workspace</dt><dd>{campaignCount}</dd></div>
					<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Browser files</dt><dd>{localCount}</dd></div>
				</dl>
				<div class="flex flex-wrap gap-2 mt-4">
					<a href="/settings" class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">{linked ? 'Update hub link' : 'Link E-WIN Hub ID'}</a>
					<a href="/content" class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Content library</a>
					{#if isStaff}<a href="/studio" class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Open workspace</a>{/if}
					<a href="https://ewinproject.org/passport" target="_blank" rel="noreferrer" class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Central passport ↗</a>
				</div>
			</section>

			<section class="glass rounded-2xl p-5">
				<h2 class="font-display font-semibold mb-3">Skills usage</h2>
				{#if skillsUsed.length === 0}
					<p class="text-sm text-[var(--color-muted)]">No skills usage recorded yet. Run a production to build your passport.</p>
				{:else}
					<ul class="space-y-2 text-sm">
						{#each skillsUsed as skill (skill.id)}
							<li class="flex flex-wrap justify-between gap-2 px-3 py-2 rounded-lg bg-white/5">
								<span class="break-words">{skill.id} <span class="text-xs text-[var(--color-muted)]">v{skill.version}</span></span>
								<span class="text-xs text-[var(--color-muted)]">{skill.category} · {skill.invocations} run(s)</span>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		</div>

		<section class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-2">Central E-WIN ecosystem links</h2>
			<p class="text-xs text-[var(--color-muted)] mb-3">Your Viral Studio account uses a unique user ID. When you link your E-WIN Hub user ID, your brands, wallet, Skill Passport and workspace are tied to your central account.</p>
			<div class="flex flex-wrap gap-2 text-xs">
				<a href="https://ewinproject.org/hub" target="_blank" rel="noreferrer" class="px-3 py-2 rounded-lg glass hover:bg-white/10">E-WIN Hub ↗</a>
				<a href="https://ewinproject.org/wallet" target="_blank" rel="noreferrer" class="px-3 py-2 rounded-lg glass hover:bg-white/10">Central wallet ↗</a>
				<a href="https://ewinproject.org/passport" target="_blank" rel="noreferrer" class="px-3 py-2 rounded-lg glass hover:bg-white/10">Central passport ↗</a>
				<a href="/withdraw" class="px-3 py-2 rounded-lg glass hover:bg-white/10">Wallet &amp; withdrawals</a>
				<a href="/sell" class="px-3 py-2 rounded-lg glass hover:bg-white/10">Seller workspace</a>
			</div>
		</section>
	</main>
{/if}
