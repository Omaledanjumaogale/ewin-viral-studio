<script lang="ts">
	import { store, visualFamilies, overlayLayers, renderAsset } from '#lib/state.svelte';
	let notice = $state('');
	let rendering = $state(false);

	function toggleLayer(layer: string) {
		store.studio.layers[layer] = !store.studio.layers[layer];
	}

	async function renderPreview() {
		rendering = true;
		await new Promise((r) => setTimeout(r, 450));
		const slug = store.studio.family.toLowerCase().replace(/[^a-z0-9]+/g, '-');
		const a = renderAsset({
			name: `${slug}-${store.studio.ratio.replace(':', 'x')}-${Date.now().toString().slice(-5)}.mp4`,
			type: 'video',
			format: store.studio.ratio,
			duration: '00:30'
		});
		notice = `Preview rendered: ${a.name}. Sent to Asset Library as qc_pending.`;
		rendering = false;
	}
</script>

<div class="mb-6">
	<h1 class="font-display text-2xl font-bold">Creative Studio</h1>
	<p class="text-sm text-[var(--color-muted)]">Storyboard, caption editor, motion graphics, brand templates, preview &amp; render.</p>
</div>

{#if notice}
	<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice} <a href="/assets" class="underline">Open Asset Library</a></div>
{/if}

<div class="grid lg:grid-cols-3 gap-6">
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Visual template families</h2>
		<div class="grid grid-cols-2 gap-2">
			{#each visualFamilies as f}
				<button onclick={() => (store.studio.family = f)} aria-pressed={store.studio.family === f} class="text-left text-xs px-3 py-2 rounded-lg border transition {store.studio.family === f ? 'border-[#36D65C]/60 bg-[#0B8F45]/20 text-[#36D65C]' : 'bg-white/5 border-[var(--color-line)] hover:border-[#36D65C]/50'}">{f}</button>
			{/each}
		</div>
	</div>
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Brand presence</h2>
		<div class="space-y-2">
			{#each ['subtle_editorial', 'balanced_brand', 'campaign_prominent'] as lvl}
				<button onclick={() => (store.studio.brandLevel = lvl)} aria-pressed={store.studio.brandLevel === lvl} class="w-full text-left text-sm px-3 py-2 rounded-lg border transition {store.studio.brandLevel === lvl ? 'border-[#36D65C]/60 bg-[#0B8F45]/20' : 'border-[var(--color-line)] bg-white/5'}">{lvl.replace(/_/g, ' ')}</button>
			{/each}
		</div>
		<h2 class="font-display font-semibold mt-5 mb-3">Aspect ratio</h2>
		<div class="flex gap-2">
			{#each ['9:16', '1:1', '16:9'] as r}
				<button onclick={() => (store.studio.ratio = r)} aria-pressed={store.studio.ratio === r} class="flex-1 text-xs px-2 py-2 rounded-lg border transition {store.studio.ratio === r ? 'border-[#36D65C]/60 bg-[#0B8F45]/20 text-[#36D65C]' : 'border-[var(--color-line)] bg-white/5'}">{r}</button>
			{/each}
		</div>
	</div>
	<div class="glass rounded-2xl p-5">
		<h2 class="font-display font-semibold mb-3">Overlay layers (editable)</h2>
		<ul class="space-y-1 text-sm">
			{#each overlayLayers as l}
				<li class="flex items-center gap-2 px-2 py-1 rounded hover:bg-white/5">
					<input id={'layer-' + l} type="checkbox" checked={store.studio.layers[l]} onchange={() => toggleLayer(l)} class="accent-[#36D65C]" />
					<label for={'layer-' + l}>{l}</label>
				</li>
			{/each}
		</ul>
		<p class="text-xs text-[var(--color-muted)] mt-2">{Object.values(store.studio.layers).filter(Boolean).length} of {overlayLayers.length} layers active. Layers stay editable until final render.</p>
	</div>
</div>

<div class="mt-6 glass rounded-2xl p-6">
	<h2 class="font-display font-semibold mb-3">Timeline preview</h2>
	<div class="rounded-xl border border-[var(--color-line)] bg-gradient-to-br from-[#07110C] via-[#0F2418] to-[#07110C] p-6 grid place-items-center">
		<div class="rounded-2xl border border-[#36D65C]/30 bg-[#07110C]/70 shadow-2xl shadow-green-500/10 grid place-items-center text-center {store.studio.ratio === '9:16' ? 'w-44 h-72' : store.studio.ratio === '1:1' ? 'w-56 h-56' : 'w-80 h-44'}">
			<div class="p-4">
				<div class="text-[10px] uppercase tracking-widest text-[#F59A23]">{store.studio.brandLevel.replace(/_/g, ' ')}</div>
				<div class="font-display font-semibold text-sm mt-1">{store.studio.family}</div>
				<div class="text-xs text-[var(--color-muted)] mt-1">{store.studio.ratio} · captions &amp; overlays editable</div>
				{#if store.studio.layers['Subtitle track']}<div class="mt-3 text-xs px-2 py-1 rounded bg-black/50 border border-white/10">“The skill that matters more than coding…”</div>{/if}
			</div>
		</div>
	</div>
	<div class="mt-4 flex flex-wrap gap-2 items-center">
		<button onclick={renderPreview} disabled={rendering} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{rendering ? 'Rendering…' : 'Render preview'}</button>
		<span class="text-xs text-[var(--color-muted)]">Rendering adds a QC-pending asset to the Asset Library.</span>
	</div>
</div>
