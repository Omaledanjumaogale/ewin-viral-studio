<script lang="ts">
	import { campaigns } from '#lib/data';
</script>

<div class="flex items-center justify-between mb-6">
	<h1 class="font-display text-2xl font-bold">Campaigns</h1>
	<button class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">+ New</button>
</div>

<div class="grid gap-4">
	{#each campaigns as c}
		<a href={'/campaigns/' + c.id} class="glass rounded-2xl p-5 flex flex-col md:flex-row md:items-center gap-4 perspective-card">
			<div class="flex-1">
				<div class="flex items-center gap-3 mb-1">
					<span class="font-display font-semibold">{c.name}</span>
					<span class="text-xs px-2 py-0.5 rounded-full bg-[#0B8F45]/20 text-[#36D65C] border border-[#36D65C]/30">{c.status}</span>
				</div>
				<p class="text-sm text-[var(--color-muted)]">{c.brief}</p>
				<div class="text-xs text-[var(--color-muted)] mt-2">{c.franchise} · {c.audience} · {c.assets} assets</div>
			</div>
			<div class="text-xs text-[var(--color-muted)]">{c.created}</div>
		</a>
	{/each}
</div>
