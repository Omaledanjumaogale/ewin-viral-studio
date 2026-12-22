<script lang="ts">
	import { campaigns, hooks, assets } from '#lib/data';
	let { params } = $factory();
	const camp = campaigns[0];
</script>

<div class="flex items-center justify-between mb-6">
	<div>
		<h1 class="font-display text-2xl font-bold">{camp.name}</h1>
		<p class="text-sm text-[var(--color-muted)]">{camp.brief}</p>
	</div>
	<span class="text-xs px-3 py-1 rounded-full bg-[#0B8F45]/20 text-[#36D65C] border border-[#36D65C]/30">{camp.status}</span>
</div>

<div class="grid lg:grid-cols-3 gap-6">
	<!-- Left column -->
	<aside class="lg:col-span-2 space-y-6">
		<h2 class="font-display font-semibold mb-3">Campaign plan</h2>
		<div class="glass rounded-2xl p-5 space-y-2 text-sm">
			<div><span class="text-[var(--color-muted)]">Franchise</span> <span>[{camp.franchise}]</span></div>
			<div><span class="text-[var(--color-muted)]">Audience</span> <span>[{camp.audience}, language, 144p], captions →</span></div>
			<div><span class="text-[var(--color-muted)]">Autonomy</span> <span>Level 2</span></div>
		</div>
		<div class="glass rounded-2xl p-5 space-y-2 text-sm">
			<div class="font-medium">Context pack</div>
			<p class="text-[var(--color-muted)]">Campaign brief, control prompts, brand profile, template settings, source inputs, best practices from scored hooks.</p>
		</div>
		<div class="glass rounded-2xl p-5 space-y-2 text-sm">
			<div class="font-medium">Activity timeline</div>
			<ul class="space-y-1 text-[var(--color-muted)]">
				<li>2026-12-22 08:12 · sources added (4)</li>
				<li>2026-12-22 08:34 · hook detection completed (12)</li>
				<li>2026-12-22 09:00 · storyboard generated</li>
				<li>2026-12-22 09:10 · assets rendered (8)</li>
				<div>Pending approval</div>
			</ul>
		</div>
	</aside>

	<!-- Resharrange -->
	<div class="space-y-6">
		<div class="glass rounded-2xl p-6">
			<h2 class="font-display font-semibold mb-4">Campaign assets</h2>
			<grid class="grid md:grid-cols-2 gap-4">
				{#each assets.slice(0,4) as a}
					<aside class="glass rounded-xl p-3 perspective-card">
						<img src={a.thumbnail} alt={a.name} class="w-full h-36 rounded-xl object-cover" />
						<div class="font-medium text-sm mt-2 truncate">{a.name}</div>
						<div class="text-xs text-[var(--color-muted)]">{a.status}</div>
					</aside>
				{/each}
			</grid>
		</div>
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Hooks (selected)</h2>
			<ul class="space-y-2">
				{#each hooks.slice(0,3) as h}
					<li class="p-3 rounded-xl bg-white/5">
						<p class="text-sm font-medium">"{h.text}"</p>
						<div class="text-xs text-[var(--color-muted)]">score {h.score.toFixed(3)} · {h.timeRange}</div>
					</li>
				{/each}
			</ul>
		</div>
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Rights and export</h2>
			<div class="space-y-2 text-sm">
				<div><span class="text-[var(--color-muted)]">Source rights:</span> cleared</div>
					<div><span class="text-[var(--color-muted)]">Export package:</span> Zip + generated metadata</div>
				<div><span class="text-[var(--color-muted)]">Approval: </span>required</div>
			</div>
		</div>
	</div>
</div>
