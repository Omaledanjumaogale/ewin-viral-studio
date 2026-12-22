<script lang="ts">
	import { assets } from '#lib/data';
</script>

<div class="flex items-center justify-between mb-6">
	<h1 class="font-display text-2xl font-bold">Asset Library</h1>
	<button class="px-4 py-2 rounded-lg glass text-sm">Export ZIP</button>
</div>

<div class="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
	{#each assets as a}
		<div class="glass rounded-2xl p-5 perspective-card">
			<div class="h-32 rounded-xl bg-gradient-to-br from-[#0F2418] to-[#07110C] border border-[var(--color-line)] grid place-items-center text-[var(--color-muted)] text-xs mb-3">
				{a.type.toUpperCase()} · {a.format}
			</div>
			<div class="font-medium text-sm truncate">{a.name}</div>
			<div class="flex items-center justify-between mt-2 text-xs text-[var(--color-muted)]">
				<span>{a.status}</span>
				{#if a.duration}<span>{a.duration}</span>{/if}
			</div>
		</div>
	{/each}
</div>
