<script lang="ts">
	import { page } from '$app/state';
	import { store, setCampaignStatus, setAssetStatus } from '#lib/state.svelte';
	import { exportCampaignZip } from '#lib/export';
	const id = $derived(page.params.id);
	const c = $derived(store.campaigns.find((x) => x.id === id));
	const clearedSources = $derived(store.sources.filter((s) => s.rights === 'cleared'));
	const pendingSources = $derived(store.sources.filter((s) => s.rights !== 'cleared'));
	let message = $state('');
	let exporting = $state(false);

	async function doExport() {
		if (!c) return;
		exporting = true;
		const file = await exportCampaignZip(c.id);
		setCampaignStatus(c.id, 'exported');
		message = `Downloaded ${file}`;
		exporting = false;
	}
</script>

{#if !c}
	<div class="glass rounded-2xl p-8 text-center">
		<p class="text-sm text-[var(--color-muted)]">Campaign not found.</p>
		<a href="/campaigns" class="text-sm text-[#36D65C] hover:underline mt-2 inline-block">← Back to campaigns</a>
	</div>
{:else}
	<div class="mb-6">
		<a href="/campaigns" class="text-sm text-[var(--color-muted)] hover:text-[#36D65C]">← Campaigns</a>
		<h1 class="font-display text-2xl font-bold mt-2">{c.name}</h1>
		<p class="text-sm text-[var(--color-muted)]">{c.brief}</p>
	</div>

	{#if message}
		<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{message}</div>
	{/if}

	<div class="grid lg:grid-cols-3 gap-6">
		<div class="lg:col-span-2 space-y-6">
			<div class="glass rounded-2xl p-5">
				<h2 class="font-display font-semibold mb-3">Research & story angles</h2>
				<ul class="space-y-2 text-sm">
					<li class="flex gap-2"><span class="text-[#36D65C]">1.</span> Practical problem — direct question hook</li>
					<li class="flex gap-2"><span class="text-[#36D65C]">2.</span> Contrarian insight — verified claim</li>
					<li class="flex gap-2"><span class="text-[#36D65C]">3.</span> Human story — cinematic opening</li>
					<li class="flex gap-2"><span class="text-[#36D65C]">4.</span> Light education — animated explainer</li>
				</ul>
				<div class="mt-4 pt-4 border-t border-[var(--color-line)] grid sm:grid-cols-2 gap-2 text-xs">
					<div class="px-3 py-2 rounded-lg bg-[#0B8F45]/10 border border-[#36D65C]/20 text-[#36D65C]">{clearedSources.length} cleared source(s) eligible</div>
					<div class="px-3 py-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-200">{pendingSources.length} source(s) blocked by rights gate</div>
				</div>
			</div>
			<div class="glass rounded-2xl p-5">
				<h2 class="font-display font-semibold mb-3">Hooks (top candidates)</h2>
				<div class="space-y-3">
					{#each [...store.hooks].sort((a, b) => b.score - a.score).slice(0, 4) as h (h.id)}
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
							<div class="flex items-center justify-between mb-1 gap-3">
								<span class="text-sm font-medium">"{h.text}"</span>
								<span class="text-xs text-[#36D65C] font-mono">{h.score.toFixed(2)}</span>
							</div>
							<div class="text-xs text-[var(--color-muted)]">{h.timeRange} · source {h.source}</div>
						</div>
					{/each}
				</div>
			</div>
		</div>
		<div class="space-y-6">
			<div class="glass rounded-2xl p-5">
				<h2 class="font-display font-semibold mb-3">Status</h2>
				<div class="text-sm space-y-2">
					<div class="flex justify-between"><span class="text-[var(--color-muted)]">State</span><span>{c.status}</span></div>
					<div class="flex justify-between"><span class="text-[var(--color-muted)]">Assets</span><span>{c.assets}</span></div>
					<div class="flex justify-between"><span class="text-[var(--color-muted)]">Franchise</span><span>{c.franchise}</span></div>
					<div class="flex justify-between"><span class="text-[var(--color-muted)]">Audience</span><span>{c.audience}</span></div>
				</div>
			</div>
			<div class="glass rounded-2xl p-5">
				<h2 class="font-display font-semibold mb-3">Assets</h2>
				<div class="space-y-2">
					{#each store.assets.slice(0, 5) as a (a.id)}
						<div class="flex items-center justify-between text-sm gap-2">
							<span class="truncate">{a.name}</span>
							{#if a.status === 'qc_pending' || a.status === 'rendered'}
								<button onclick={() => setAssetStatus(a.id, 'approved')} class="text-xs px-2 py-0.5 rounded bg-[#0B8F45]/20 text-[#36D65C] border border-[#36D65C]/30 shrink-0">Approve</button>
							{:else}
								<span class="text-xs text-[var(--color-muted)] shrink-0">{a.status}</span>
							{/if}
						</div>
					{/each}
				</div>
				<a href="/assets" class="text-xs text-[#36D65C] hover:underline mt-3 inline-block">Open Asset Library →</a>
			</div>
			<div class="flex flex-col gap-2">
				<button onclick={doExport} disabled={exporting} class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{exporting ? 'Packaging…' : 'Approve & export ZIP'}</button>
				{#if c.status !== 'draft'}
					<button onclick={() => setCampaignStatus(c.id, 'draft')} class="px-4 py-2.5 rounded-xl glass text-sm">Request revision</button>
				{:else}
					<button onclick={() => setCampaignStatus(c.id, 'running')} class="px-4 py-2.5 rounded-xl glass text-sm">Start production</button>
				{/if}
			</div>
		</div>
	</div>
{/if}
