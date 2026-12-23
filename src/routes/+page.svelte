<script lang="ts">
	import Scene3D from '#lib/components/Scene3D.svelte';
	import { goto } from '$app/navigation';
	import { store, createCampaign, kpiSummary, franchisesList } from '#lib/state.svelte';

	let brief = $state('');
	let objective = $state('Short-form video campaign');
	let audience = $state('Graduates & early career');
	let franchise = $state('Opportunity Radar');
	let autonomy = $state('Level 2 — Autonomous prep');
	let error = $state('');
	let creating = $state(false);

	const kpis = $derived.by(() => {
		const k = kpiSummary();
		return [
			{ label: 'Active campaigns', value: String(k.activeCampaigns), delta: `${store.campaigns.length} total` },
			{ label: 'Assets ready for review', value: String(k.reviewAssets), delta: `${k.approvedAssets} approved` },
			{ label: 'Render approval rate', value: `${k.renderSuccess}%`, delta: 'based on current assets' },
			{ label: 'Credits remaining', value: `${Math.max(0, store.quota.limit - store.quota.used).toLocaleString()}`, delta: `${Math.round((store.quota.used / store.quota.limit) * 100)}% used` }
		];
	});

	async function generate() {
		if (brief.trim().length < 8) {
			error = 'Add a brief with at least 8 characters.';
			return;
		}
		error = '';
		creating = true;
		const c = createCampaign({ brief, audience, franchise, objective, autonomy });
		await goto(`/campaigns/${c.id}`);
	}
</script>

<section class="grid lg:grid-cols-5 gap-6">
	<div class="lg:col-span-3 glass-strong rounded-2xl p-6 relative overflow-hidden min-h-[360px]">
		<div class="absolute inset-0 opacity-40">
			<Scene3D />
		</div>
		<div class="relative z-10 max-w-xl">
			<div class="text-xs uppercase tracking-widest text-[var(--color-muted)] mb-2">E-WIN Viral Studio</div>
			<h1 class="font-display text-4xl lg:text-5xl font-bold leading-tight">
				One brief. <span class="text-gradient">Many creative possibilities.</span>
			</h1>
			<p class="mt-3 text-[var(--color-muted)] text-sm leading-relaxed">
				A skills-driven, model-agnostic content operating system. Discover, understand, create, validate and export complete multi-format campaigns — with human control over consequential actions.
			</p>
			<div class="mt-6 flex flex-wrap gap-2">
				<span class="px-3 py-1 rounded-full bg-white/5 border border-[var(--color-line)] text-xs">Skills-first</span>
				<span class="px-3 py-1 rounded-full bg-white/5 border border-[var(--color-line)] text-xs">Model-agnostic</span>
				<span class="px-3 py-1 rounded-full bg-white/5 border border-[var(--color-line)] text-xs">Rights-aware</span>
				<span class="px-3 py-1 rounded-full bg-white/5 border border-[var(--color-line)] text-xs">Deterministic rendering</span>
			</div>
		</div>
	</div>

	<div class="lg:col-span-2 grid grid-cols-2 gap-4">
		{#each kpis as k}
			<div class="glass rounded-2xl p-5 perspective-card">
				<div class="text-xs text-[var(--color-muted)]">{k.label}</div>
				<div class="font-display text-3xl font-bold mt-2 text-gradient">{k.value}</div>
				<div class="text-xs text-[var(--color-muted)] mt-1">{k.delta}</div>
			</div>
		{/each}
	</div>
</section>

<section id="new-campaign" class="mt-8 glass-strong rounded-2xl p-6 scroll-mt-24">
	<h2 class="font-display text-xl font-semibold mb-4">New campaign brief</h2>
	<form onsubmit={(e) => { e.preventDefault(); generate(); }}>
		<div class="grid lg:grid-cols-2 gap-4">
			<div class="lg:col-span-2">
				<label for="brief" class="text-xs text-[var(--color-muted)] mb-1 block">Topic / idea / URL / upload</label>
				<textarea id="brief" bind:value={brief} rows="3" placeholder="e.g. Turn trending AI skills into short explainer videos for young professionals…" class="w-full px-4 py-3 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[#36D65C]/60 resize-none"></textarea>
			</div>
			<div>
				<label for="objective" class="text-xs text-[var(--color-muted)] mb-1 block">Objective</label>
				<select id="objective" bind:value={objective} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					<option>Short-form video campaign</option>
					<option>Long-form explainer</option>
					<option>Multi-source editorial</option>
					<option>Audio-to-content</option>
					<option>Repackaging from master</option>
				</select>
			</div>
			<div>
				<label for="audience" class="text-xs text-[var(--color-muted)] mb-1 block">Audience</label>
				<select id="audience" bind:value={audience} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					<option>Graduates &amp; early career</option>
					<option>Students</option>
					<option>Professionals</option>
					<option>Entrepreneurs</option>
					<option>General public</option>
				</select>
			</div>
			<div>
				<label for="franchise" class="text-xs text-[var(--color-muted)] mb-1 block">Franchise</label>
				<select id="franchise" bind:value={franchise} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each franchisesList as f}<option>{f}</option>{/each}
				</select>
			</div>
			<div>
				<label for="autonomy" class="text-xs text-[var(--color-muted)] mb-1 block">Autonomy</label>
				<select id="autonomy" bind:value={autonomy} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					<option>Level 0 — Manual</option>
					<option>Level 1 — Assisted</option>
					<option>Level 2 — Autonomous prep</option>
					<option>Level 3 — Authorized distribution</option>
				</select>
			</div>
		</div>
		{#if error}
			<div role="alert" class="mt-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>
		{/if}
		<div class="mt-5 flex flex-wrap gap-3 items-center">
			<button type="submit" disabled={creating} class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90 disabled:opacity-60">
				{creating ? 'Creating…' : 'Generate campaign plan'}
			</button>
			<a href="/sources" class="px-5 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Import URL / upload</a>
			<span class="text-xs text-[var(--color-muted)]">Campaign is saved locally and recorded in the audit log.</span>
		</div>
	</form>
</section>

<section class="mt-8">
	<div class="flex items-center justify-between mb-4">
		<h2 class="font-display text-xl font-semibold">Recent campaigns</h2>
		<a href="/campaigns" class="text-sm text-[#36D65C] hover:underline">View all →</a>
	</div>
	<div class="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
		{#each store.campaigns.slice(0, 4) as c (c.id)}
			<a href={'/campaigns/' + c.id} class="glass rounded-2xl p-5 perspective-card block">
				<div class="flex items-center justify-between mb-2">
					<span class="text-xs px-2 py-0.5 rounded-full bg-[#0B8F45]/20 text-[#36D65C] border border-[#36D65C]/30">{c.status}</span>
					<span class="text-xs text-[var(--color-muted)]">{c.assets} assets</span>
				</div>
				<div class="font-display font-semibold text-base mt-1">{c.name}</div>
				<div class="text-xs text-[var(--color-muted)] mt-1">{c.franchise}</div>
				<p class="text-xs text-[var(--color-muted)] mt-3 line-clamp-2">{c.brief}</p>
				<div class="text-xs text-[var(--color-muted)] mt-4">{c.created}</div>
			</a>
		{/each}
	</div>
</section>
