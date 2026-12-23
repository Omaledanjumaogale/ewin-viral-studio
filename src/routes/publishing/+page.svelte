<script lang="ts">
	import { store, togglePlatform, schedulePost, approvePost } from '#lib/state.svelte';
	let assetId = $state('');
	let platform = $state('youtube');
	let when = $state('');
	let notice = $state('');

	const approvedAssets = $derived(store.assets.filter((a) => a.status === 'approved'));
	const connected = $derived(store.platforms.filter((p) => p.connected));

	function schedule(e: SubmitEvent) {
		e.preventDefault();
		const asset = assetId || approvedAssets[0]?.id || store.assets[0]?.id;
		const plat = connected.find((p) => p.id === platform) ?? connected[0];
		if (!asset) {
			notice = 'No asset available to schedule.';
			return;
		}
		if (!plat) {
			notice = 'Connect a platform first.';
			return;
		}
		const post = schedulePost(asset, plat.name, when.replace('T', ' '));
		notice = `Post ${post.status.replace('_', ' ')}: ${post.asset} → ${post.platform}`;
	}
</script>

<h1 class="font-display text-2xl font-bold mb-6">Publishing &amp; Distribution</h1>

{#if notice}
	<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
{/if}

<div class="grid lg:grid-cols-2 gap-6">
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Platform connections</h2>
		<ul class="space-y-2 text-sm">
			{#each store.platforms as p (p.id)}
				<li class="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5">
					<span>{p.name} <span class="text-xs {p.connected ? 'text-[#36D65C]' : 'text-[var(--color-muted)]'}">· {p.connected ? 'Connected' : 'Not connected'}</span></span>
					<button onclick={() => togglePlatform(p.id)} class="text-xs px-2.5 py-1 rounded-lg glass hover:bg-white/10">{p.connected ? 'Disconnect' : 'Connect'}</button>
				</li>
			{/each}
		</ul>
	</div>
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Approval policy</h2>
		<p class="text-sm text-[var(--color-muted)]">External publication requires explicit user authorization and applicable platform permissions. Level 3 autonomy may schedule approved assets only.</p>
		<div class="mt-4 space-y-2 text-sm">
			<div class="flex justify-between"><span class="text-[var(--color-muted)]">Publishing</span><span>{store.policies.externalPublishing ? 'Level 3 authorized' : 'Approval required'}</span></div>
			<div class="flex justify-between"><span class="text-[var(--color-muted)]">Scheduling</span><span>Enabled</span></div>
			<div class="flex justify-between"><span class="text-[var(--color-muted)]">Retry on failure</span><span>Yes (3x)</span></div>
		</div>
	</div>
	<form class="glass rounded-2xl p-5 lg:col-span-2 grid md:grid-cols-4 gap-3 items-end" onsubmit={schedule}>
		<div>
			<label for="pub-asset" class="text-xs text-[var(--color-muted)] mb-1 block">Asset</label>
			<select id="pub-asset" bind:value={assetId} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
				{#each store.assets as a}<option value={a.id}>{a.name} · {a.status}</option>{/each}
			</select>
		</div>
		<div>
			<label for="pub-platform" class="text-xs text-[var(--color-muted)] mb-1 block">Platform</label>
			<select id="pub-platform" bind:value={platform} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
				{#each connected as p}<option value={p.id}>{p.name}</option>{/each}
			</select>
		</div>
		<div>
			<label for="pub-when" class="text-xs text-[var(--color-muted)] mb-1 block">Schedule (optional)</label>
			<input id="pub-when" type="datetime-local" bind:value={when} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<button type="submit" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Schedule post</button>
	</form>
	<div class="glass rounded-2xl p-5 lg:col-span-2">
		<h2 class="font-display font-semibold mb-3">Publishing queue</h2>
		{#if store.posts.length === 0}
			<p class="text-sm text-[var(--color-muted)]">No posts yet. Approved assets can be scheduled above. Unapproved assets wait for human approval.</p>
		{:else}
			<ul class="space-y-2 text-sm">
				{#each store.posts as p (p.id)}
					<li class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/5">
						<span>{p.asset} → {p.platform} · <span class="text-xs text-[var(--color-muted)]">{p.when}</span></span>
						<span class="flex items-center gap-2">
							<span class="text-xs px-2 py-0.5 rounded-full border border-[var(--color-line)] {p.status === 'scheduled' ? 'text-[#36D65C]' : 'text-yellow-300'}">{p.status.replace('_', ' ')}</span>
							{#if p.status === 'awaiting_approval'}
								<button onclick={() => approvePost(p.id)} class="text-xs text-[#36D65C] hover:underline">Approve</button>
							{/if}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
