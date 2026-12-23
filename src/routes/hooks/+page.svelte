<script lang="ts">
	import { store, addHook, rescoreHooks, scoreHookText } from '#lib/state.svelte';
	let candidate = $state('');
	let sourceId = $state('s1');
	let notice = $state('');
	const sorted = $derived([...store.hooks].sort((a, b) => b.score - a.score));
	const preview = $derived(candidate.trim().length > 3 ? scoreHookText(candidate) : null);

	function detect() {
		rescoreHooks();
		notice = `Detection run complete · ${store.hooks.length} candidates rescored.`;
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (candidate.trim().length < 6) {
			notice = 'Enter a hook candidate with at least 6 characters.';
			return;
		}
		addHook(candidate, sourceId, '00:00–00:12');
		notice = 'Candidate added and scored.';
		candidate = '';
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3 mb-6">
	<div>
		<h1 class="font-display text-2xl font-bold">Hook Laboratory</h1>
		<p class="text-sm text-[var(--color-muted)]">Scores rank candidates; they do not predict guaranteed virality.</p>
	</div>
	<button onclick={detect} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Run detection</button>
</div>

{#if notice}
	<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
{/if}

<form class="glass rounded-2xl p-5 mb-6 grid lg:grid-cols-[1fr_auto_auto] gap-3 items-end" onsubmit={submit}>
	<div>
		<label for="hook-text" class="text-xs text-[var(--color-muted)] mb-1 block">New hook candidate</label>
		<input id="hook-text" bind:value={candidate} placeholder="e.g. Why most graduates fail the first job interview." class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)]" />
	</div>
	<div>
		<label for="hook-source" class="text-xs text-[var(--color-muted)] mb-1 block">Source</label>
		<select id="hook-source" bind:value={sourceId} class="px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
			{#each store.sources as s}<option value={s.id}>{s.id} · {s.rights}</option>{/each}
		</select>
	</div>
	<button type="submit" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Add candidate</button>
	{#if preview}
		<div class="lg:col-span-3 text-xs text-[var(--color-muted)]">Live preview score: <span class="text-[#36D65C] font-mono">{preview.score.toFixed(2)}</span> · curiosity {(preview.dimensions.curiosity * 100).toFixed(0)} · clarity {(preview.dimensions.clarity * 100).toFixed(0)} · surprise {(preview.dimensions.surprise * 100).toFixed(0)}</div>
	{/if}
</form>

<div class="grid lg:grid-cols-2 gap-4">
	{#each sorted as h (h.id)}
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
