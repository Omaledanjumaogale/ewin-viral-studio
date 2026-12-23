<script lang="ts">
	import { store, kpiSummary, estimatedCost } from '#lib/state.svelte';
	const k = $derived(kpiSummary());
	const statusCounts = $derived(
		['approved', 'qc_pending', 'rendered', 'rejected'].map((s) => ({ status: s, count: store.assets.filter((a) => a.status === s).length }))
	);
	const maxCount = $derived(Math.max(1, ...statusCounts.map((s) => s.count)));
	const pipelineCounts = $derived.by(() => {
		const map = new Map<string, number>();
		for (const p of store.pipelines) map.set(p.pipeline, (map.get(p.pipeline) ?? 0) + 1);
		return [...map.entries()];
	});
</script>

<h1 class="font-display text-2xl font-bold mb-6">Analytics &amp; Intelligence</h1>
<div class="grid md:grid-cols-4 gap-4 mb-6">
	<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Approved assets</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{k.approvedAssets}</div></div>
	<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Awaiting review</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{k.reviewAssets}</div></div>
	<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Pipeline runs</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{store.pipelines.length}</div></div>
	<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Est. model spend</div><div class="font-display text-3xl font-bold mt-2 text-gradient">${estimatedCost()}</div></div>
</div>
<div class="grid lg:grid-cols-2 gap-6">
	<div class="glass rounded-2xl p-6">
		<h2 class="font-display font-semibold mb-4">Assets by quality status</h2>
		<div class="space-y-4">
			{#each statusCounts as row}
				<div>
					<div class="flex justify-between text-xs mb-1"><span class="text-[var(--color-muted)]">{row.status}</span><span>{row.count}</span></div>
					<div class="h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#0B8F45] to-[#36D65C]" style="width:{(row.count / maxCount) * 100}%"></div></div>
				</div>
			{/each}
		</div>
		<p class="text-xs text-[var(--color-muted)] mt-4">All figures come from current application state. They are demo records, not platform analytics.</p>
	</div>
	<div class="glass rounded-2xl p-6">
		<h2 class="font-display font-semibold mb-3">Creative experiments</h2>
		<p class="text-sm text-[var(--color-muted)]">Compare hook variants, first-frame treatments, duration, caption style, visual family and CTA. Account for audience, timing and platform differences before declaring a winner.</p>
		<h3 class="font-display font-semibold text-sm mt-5 mb-2">Pipeline activity</h3>
		{#if pipelineCounts.length === 0}
			<p class="text-sm text-[var(--color-muted)]">No pipeline runs yet. Start one in <a href="/skills" class="text-[#36D65C] underline">Skills &amp; Pipelines</a>.</p>
		{:else}
			<ul class="space-y-1 text-sm">
				{#each pipelineCounts as [name, count]}
					<li class="flex justify-between px-3 py-2 rounded-lg bg-white/5"><span>{name}</span><span class="text-[#36D65C]">{count}</span></li>
				{/each}
			</ul>
		{/if}
		<h3 class="font-display font-semibold text-sm mt-5 mb-2">Rights distribution</h3>
		<div class="flex flex-wrap gap-2 text-xs">
			{#each ['cleared', 'pending_review', 'restricted', 'unknown', 'expired'] as r}
				<span class="px-2.5 py-1 rounded-full border border-[var(--color-line)] bg-white/5">{r}: {store.sources.filter((s) => s.rights === r).length}</span>
			{/each}
		</div>
	</div>
</div>
