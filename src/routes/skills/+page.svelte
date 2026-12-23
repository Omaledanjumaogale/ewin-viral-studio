<script lang="ts">
	import { store, pipelineSteps, runPipeline, advancePipeline, completePipeline } from '#lib/state.svelte';
	const statusColor: Record<string, string> = {
		stable: 'bg-[#0B8F45]/20 text-[#36D65C] border-[#36D65C]/30',
		staging: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30',
		draft: 'bg-gray-500/10 text-gray-300 border-gray-500/30',
		deprecated: 'bg-red-500/10 text-red-300 border-red-500/30'
	};
	const pipelines = Object.keys(pipelineSteps);
	let selected = $state(pipelines[0]);
	let notice = $state('');

	function start() {
		const run = runPipeline(selected);
		notice = `Pipeline ${run.pipeline} queued as ${run.id}.`;
	}

	function step(id: string) {
		advancePipeline(id);
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3 mb-6">
	<h1 class="font-display text-2xl font-bold">Skills &amp; Pipelines</h1>
	<div class="flex items-center gap-2 text-xs text-[var(--color-muted)]">{store.skills.length} skills · {store.pipelines.length} runs this session</div>
</div>

{#if notice}
	<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
{/if}

<div class="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
	{#each store.skills as s (s.id)}
		<div class="glass rounded-2xl p-5 perspective-card">
			<div class="flex items-center justify-between mb-2">
				<span class="font-mono text-sm text-[#36D65C] break-all">{s.id}</span>
				<span class="text-xs px-2 py-0.5 rounded-full border {statusColor[s.status]}">{s.status}</span>
			</div>
			<div class="text-xs text-[var(--color-muted)] mb-2">v{s.version} · {s.category} · risk: {s.risk}</div>
			<p class="text-sm">{s.description}</p>
			<div class="text-xs text-[var(--color-muted)] mt-3">{s.invocations.toLocaleString()} invocations</div>
		</div>
	{/each}
</div>

<div class="mt-8 grid lg:grid-cols-2 gap-6">
	<div class="glass rounded-2xl p-6">
		<h2 class="font-display font-semibold mb-3">Pipeline builder</h2>
		<label for="pipeline-select" class="text-xs text-[var(--color-muted)] mb-1 block">Select pipeline</label>
		<select id="pipeline-select" bind:value={selected} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
			{#each pipelines as p}<option value={p}>{p}</option>{/each}
		</select>
		<ol class="mt-4 space-y-1.5 text-sm">
			{#each pipelineSteps[selected] ?? [] as stepName, i}
				<li class="flex gap-2 items-center px-3 py-1.5 rounded-lg bg-white/5"><span class="text-xs text-[#36D65C] font-mono w-5">{String(i + 1).padStart(2, '0')}</span>{stepName}</li>
			{/each}
		</ol>
		<button onclick={start} class="mt-4 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Queue pipeline run</button>
	</div>

	<div class="glass rounded-2xl p-6">
		<h2 class="font-display font-semibold mb-3">Runs &amp; checkpoints</h2>
		{#if store.pipelines.length === 0}
			<p class="text-sm text-[var(--color-muted)]">No runs yet. Queue a pipeline to see checkpoint progress, retries and completion state.</p>
		{:else}
			<div class="space-y-3">
				{#each store.pipelines as run (run.id)}
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div>
								<div class="text-sm font-medium">{run.pipeline}</div>
								<div class="text-xs text-[var(--color-muted)] font-mono">{run.id} · {run.started}</div>
							</div>
							<span class="text-xs px-2 py-0.5 rounded-full border border-[var(--color-line)] {run.status === 'complete' ? 'text-[#36D65C]' : run.status === 'running' ? 'text-yellow-300' : 'text-[var(--color-muted)]'}">{run.status}</span>
						</div>
						<div class="mt-3 space-y-1 text-xs">
							{#each run.steps as st}
								<div class="flex items-center gap-2">
									<span class="w-4 text-center {st.status === 'done' ? 'text-[#36D65C]' : 'text-[var(--color-muted)]'}">{st.status === 'done' ? '✓' : '○'}</span>
									<span class={st.status === 'done' ? 'text-[var(--color-muted)] line-through' : ''}>{st.name}</span>
								</div>
							{/each}
						</div>
						{#if run.status !== 'complete'}
							<div class="mt-3 flex gap-2">
								<button onclick={() => step(run.id)} class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Advance checkpoint</button>
								<button onclick={() => completePipeline(run.id)} class="px-3 py-1.5 rounded-lg bg-[#0B8F45]/30 border border-[#36D65C]/30 text-xs text-[#36D65C]">Complete run</button>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
