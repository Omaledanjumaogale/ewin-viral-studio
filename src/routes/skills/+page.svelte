<script lang="ts">
	import { skills } from '#lib/data';
	const statusColor: Record<string, string> = {
		stable: 'bg-[#0B8F45]/20 text-[#36D65C] border-[#36D65C]/30',
		staging: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30',
		draft: 'bg-gray-500/10 text-gray-300 border-gray-500/30',
		deprecated: 'bg-red-500/10 text-red-300 border-red-500/30'
	};
</script>

<div class="flex items-center justify-between mb-6">
	<h1 class="font-display text-2xl font-bold">Skills & Pipelines</h1>
	<button class="px-4 py-2 rounded-lg glass text-sm">+ New skill</button>
</div>

<div class="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
	{#each skills as s}
		<div class="glass rounded-2xl p-5 perspective-card">
			<div class="flex items-center justify-between mb-2">
				<span class="font-mono text-sm text-[#36D65C]">{s.id}</span>
				<span class="text-xs px-2 py-0.5 rounded-full border {statusColor[s.status]}">{s.status}</span>
			</div>
			<div class="text-xs text-[var(--color-muted)] mb-2">v{s.version} · {s.category} · risk: {s.risk}</div>
			<p class="text-sm">{s.description}</p>
			<div class="text-xs text-[var(--color-muted)] mt-3">{s.invocations.toLocaleString()} invocations</div>
		</div>
	{/each}
</div>

<div class="mt-8 glass rounded-2xl p-6">
	<h2 class="font-display font-semibold mb-3">Pipelines</h2>
	<ul class="space-y-2 text-sm">
		<li class="px-3 py-2 rounded-lg bg-white/5">Topic → Campaign (A)</li>
		<li class="px-3 py-2 rounded-lg bg-white/5">URL → Finished assets (B)</li>
		<li class="px-3 py-2 rounded-lg bg-white/5">Multi-source editorial compilation (C)</li>
		<li class="px-3 py-2 rounded-lg bg-white/5">Batch creative variations (D)</li>
		<li class="px-3 py-2 rounded-lg bg-white/5">Song / audio-to-content (E)</li>
		<li class="px-3 py-2 rounded-lg bg-white/5">Film editorial (F)</li>
		<li class="px-3 py-2 rounded-lg bg-white/5">Asset repackaging (G)</li>
	</ul>
</div>
