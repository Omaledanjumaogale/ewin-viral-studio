<script lang="ts">
	const layers = ['Brand identifier', 'Series label', 'Topic headline', 'Context / attribution', 'Subtitle track', 'CTA', 'E-WIN destination', 'Progress indicator', 'Licence notice'];
	const families = ['Cinematic documentary', 'Editorial newsroom', 'Podcast conversation', 'Comedy & reaction', 'Educational explainer', 'Business insight', 'Motivational storytelling', 'Technology & future', 'Minimal typography', 'Data & infographic'];
	let brandLevel = $state('balanced_brand');
</script>

<div class="mb-6">
	<h1 class="font-display text-2xl font-bold">Creative Studio</h1>
	<p class="text-sm text-[var(--color-muted)]">Storyboard, caption editor, motion graphics, brand templates, preview & render.</p>
</div>

<div class="grid lg:grid-cols-3 gap-6">
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Visual template families</h2>
		<div class="grid grid-cols-2 gap-2">
			{#each families as f}
				<button class="text-left text-xs px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] hover:border-[#36D65C]/50 hover:bg-[#0B8F45]/10 transition">{f}</button>
			{/each}
		</div>
	</div>
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Brand presence</h2>
		<div class="space-y-2">
			{#each ['subtle_editorial', 'balanced_brand', 'campaign_prominent'] as lvl}
				<button onclick={() => (brandLevel = lvl)} class="w-full text-left text-sm px-3 py-2 rounded-lg border transition {brandLevel === lvl ? 'border-[#36D65C]/60 bg-[#0B8F45]/20' : 'border-[var(--color-line)] bg-white/5'}">{lvl.replace(/_/g,' ')}</button>
			{/each}
		</div>
	</div>
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Overlay layers (editable)</h2>
		<ul class="space-y-1 text-sm">
			{#each layers as l}
				<li class="flex items-center gap-2 px-2 py-1 rounded hover:bg-white/5">
					<input type="checkbox" checked class="accent-[#36D65C]" /> {l}
				</li>
			{/each}
		</ul>
	</div>
</div>

<div class="mt-6 glass rounded-2xl p-6">
	<h2 class="font-display font-semibold mb-3">Timeline preview</h2>
	<div class="h-40 rounded-xl bg-gradient-to-r from-[#07110C] via-[#0F2418] to-[#07110C] border border-[var(--color-line)] grid place-items-center text-[var(--color-muted)] text-sm">
		Preview canvas · 9:16 · 1080×1920 · captions & overlays editable until final render
	</div>
	<div class="mt-4 flex gap-2">
		<button class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Render preview</button>
		<button class="px-4 py-2 rounded-lg glass text-sm">Final render</button>
	</div>
</div>
