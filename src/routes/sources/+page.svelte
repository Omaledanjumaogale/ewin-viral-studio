<script lang="ts">
	import { sources } from '#lib/data';
	const rightsColor: Record<string, string> = {
		cleared: 'bg-[#0B8F45]/20 text-[#36D65C] border-[#36D65C]/30',
		pending_review: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30',
		restricted: 'bg-red-500/10 text-red-300 border-red-500/30',
		unknown: 'bg-gray-500/10 text-gray-300 border-gray-500/30',
		expired: 'bg-orange-500/10 text-orange-300 border-orange-500/30'
	};
</script>

<div class="flex items-center justify-between mb-6">
	<h1 class="font-display text-2xl font-bold">Source Library</h1>
	<div class="flex gap-2">
		<button class="px-4 py-2 rounded-lg glass text-sm">+ Add URL</button>
		<button class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">+ Upload</button>
	</div>
</div>

<div class="glass rounded-2xl overflow-hidden">
	<table class="w-full text-sm">
		<thead class="bg-white/5 text-[var(--color-muted)]">
			<tr>
				<th class="text-left px-5 py-3 font-medium">Source</th>
				<th class="text-left px-5 py-3 font-medium">Type</th>
				<th class="text-left px-5 py-3 font-medium">Platform</th>
				<th class="text-left px-5 py-3 font-medium">Duration</th>
				<th class="text-left px-5 py-3 font-medium">Transcript</th>
				<th class="text-left px-5 py-3 font-medium">Rights</th>
			</tr>
		</thead>
		<tbody>
			{#each sources as s}
				<tr class="border-t border-[var(--color-line)] hover:bg-white/5">
					<td class="px-5 py-3">{s.title}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.type}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.platform}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.duration}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.transcript ? 'Yes' : 'No'}</td>
					<td class="px-5 py-3"><span class="text-xs px-2 py-0.5 rounded-full border {rightsColor[s.rights]}">{s.rights}</span></td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<div class="mt-6 glass rounded-2xl p-5">
	<h2 class="font-display font-semibold mb-2">Rights gate policy</h2>
	<p class="text-sm text-[var(--color-muted)]">Unknown or restricted rights block derivative production. Only <code class="text-[#36D65C]">cleared</code> sources may pass the production rights gate. Rights restrictions propagate to all dependent derivatives and exports.</p>
</div>
