<script lang="ts">
	import { hooks } from '#lib/data';
</script>

<div class="flex items-center justify-between mb-6">
	<h1 class="font-display text-2xl font-bold">Hook Laboratory</h1>
	<button class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Run detection</button>
</div>

<div class="grid lg:grid-cols-2 gap-4">
	{#each hooks as h}
		<div class="glass rounded-2xl p-5 perspective-card">
			<div class="flex items-start justify-between gap-3">
				<p class="font-medium text-sm">"{h.text}"</p>
				<span class="font-mono text-[#36D65C] text-lg">{h.score.toFixed(2)}</span>
			</div>
			<div class="text-xs text-[var(--color-muted)] mt-2">{h.timeRange} · source {h.source}</div>
			<div class="mt-4 grid grid-cols-5 gap-2 text-xs">
				{#each Object.entries(h.dimensions) as [k, v]}
					<div>
						<div class="text-[var(--color-muted)] capitalize">{k}</div>
						<div class="h-1.5 mt-1 rounded-full bg-white/10 overflow-hidden">
							<div class="h-full bg-gradient-to-r from-[#0B8F45] to-[#36D65C]" style="width:{(v as number)*100}%"></div>
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/each}
</div>
