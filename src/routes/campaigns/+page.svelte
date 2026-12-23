<script lang="ts">
	import { store, setCampaignStatus } from '#lib/state.svelte';
	let filter = $state('all');
	const statuses = ['all', 'draft', 'running', 'review', 'approved', 'exported'];
	const visible = $derived(filter === 'all' ? store.campaigns : store.campaigns.filter((c) => c.status === filter));
</script>

<div class="flex flex-wrap items-center justify-between gap-3 mb-6">
	<h1 class="font-display text-2xl font-bold">Campaigns</h1>
	<div class="flex flex-wrap gap-2">
		{#each statuses as s}
			<button onclick={() => (filter = s)} class="px-3 py-1.5 rounded-lg text-xs border transition {filter === s ? 'border-[#36D65C]/60 bg-[#0B8F45]/20 text-[#36D65C]' : 'border-[var(--color-line)] bg-white/5 text-[var(--color-muted)]'}">{s}</button>
		{/each}
		<a href="/#new-campaign" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">+ New</a>
	</div>
</div>

{#if visible.length === 0}
	<div class="glass rounded-2xl p-8 text-center text-sm text-[var(--color-muted)]">No campaigns with status “{filter}”.</div>
{/if}

<div class="grid gap-4">
	{#each visible as c (c.id)}
		<div class="glass rounded-2xl p-5 flex flex-col md:flex-row md:items-center gap-4 perspective-card">
			<a href={'/campaigns/' + c.id} class="flex-1 block">
				<div class="flex items-center gap-3 mb-1">
					<span class="font-display font-semibold">{c.name}</span>
					<span class="text-xs px-2 py-0.5 rounded-full bg-[#0B8F45]/20 text-[#36D65C] border border-[#36D65C]/30">{c.status}</span>
				</div>
				<p class="text-sm text-[var(--color-muted)]">{c.brief}</p>
				<div class="text-xs text-[var(--color-muted)] mt-2">{c.franchise} · {c.audience} · {c.assets} assets</div>
			</a>
			<div class="flex items-center gap-3">
				<span class="text-xs text-[var(--color-muted)]">{c.created}</span>
				{#if c.status === 'draft'}
					<button onclick={() => setCampaignStatus(c.id, 'running')} class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] text-xs font-semibold">Start</button>
				{:else if c.status === 'running'}
					<button onclick={() => setCampaignStatus(c.id, 'review')} class="px-3 py-1.5 rounded-lg glass text-xs">Send to review</button>
				{:else if c.status === 'review'}
					<button onclick={() => setCampaignStatus(c.id, 'approved')} class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] text-xs font-semibold">Approve</button>
				{/if}
			</div>
		</div>
	{/each}
</div>
