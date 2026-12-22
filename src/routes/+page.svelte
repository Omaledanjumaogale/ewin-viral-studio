<script lang="ts">
	import Scene3D from '#lib/components/Scene3D.svelte';
	import { campaigns, kpis, franchises } from '#lib/data';

	let brief = $state('');
	let objective = $state('Short-form video campaign');
	let audience = $state('Graduates & early career');
	let franchise = $state('Opportunity Radar');
	let autonomy = $state('Level 2 — Autonomous prep');
</script>

<section class="grid lg:grid-cols-5 gap-6">
	<!-- Hero 3D -->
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

	<!-- KPIs -->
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

<!-- Brief input -->
<section class="mt-8 glass-strong rounded-2xl p-6">
	<h2 class="font-display text-xl font-semibold mb-4">New campaign brief</h2>
	<div class="grid lg:grid-cols-2 gap-4">
		<div class="lg:col-span-2">
			<label class="text-xs text-[var(--color-muted)] mb-1 block">Topic / idea / URL / upload</label>
			<textarea bind:value={brief} rows="3" placeholder="e.g. Turn trending AI skills into short explainer videos for young professionals…" class="w-full px-4 py-3 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[#36D65C]/60 resize-none"></textarea>
		</div>
		<div>
			<label class="text-xs text-[var(--color-muted)] mb-1 block">Objective</label>
			<select bind:value={objective} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
				<option>Short-form video campaign</option>
				<option>Long-form explainer</option>
				<option>Multi-source editorial</option>
				<option>Audio-to-content</option>
				<option>Repackaging from master</option>
			</select>
		</div>
		<div>
			<label class="text-xs text-[var(--color-muted)] mb-1 block">Audience</label>
			<select bind:value={audience} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
				<option>Graduates & early career</option>
				<option>Students</option>
				<option>Professionals</option>
				<option>Entrepreneurs</option>
				<option>General public</option>
			</select>
		</div>
		<div>
			<label class="text-xs text-[var(--color-muted)] mb-1 block">Franchise</label>
			<select bind:value={franchise} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
				{#each franchises as f}<option>{f}</option>{/each}
			</select>
		</div>
		<div>
			<label class="text-xs text-[var(--color-muted)] mb-1 block">Autonomy</label>
			<select bind:value={autonomy} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
				<option>Level 0 — Manual</option>
				<option>Level 1 — Assisted</option>
				<option>Level 2 — Autonomous prep</option>
				<option>Level 3 — Authorized distribution</option>
			</select>
		</div>
	</div>
	<div class="mt-5 flex flex-wrap gap-3">
		<button class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Generate campaign plan</button>
		<button class="px-5 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Save as draft</button>
		<button class="px-5 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Import URL / upload</button>
	</div>
</section>

<!-- Recent campaigns -->
<section class="mt-8">
	<div class="flex items-center justify-between mb-4">
		<h2 class="font-display text-xl font-semibold">Recent campaigns</h2>
		<a href="/campaigns" class="text-sm text-[#36D65C] hover:underline">View all →</a>
	</div>
	<div class="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
		{#each campaigns as c}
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
