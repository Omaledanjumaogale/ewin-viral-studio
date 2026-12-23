<script lang="ts">
	import { store, setAssetStatus } from '#lib/state.svelte';
	import { exportCampaignZip } from '#lib/export';
	let selected = $state<Record<string, boolean>>({});
	let exporting = $state(false);
	let notice = $state('');

	const ids = $derived(store.assets.filter((a) => selected[a.id]).map((a) => a.id));

	async function exportZip() {
		exporting = true;
		const file = await exportCampaignZip(store.campaigns[0]?.id, ids.length ? ids : undefined);
		notice = `Downloaded ${file} (${(ids.length || store.assets.length)} assets, manifest included).`;
		exporting = false;
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3 mb-6">
	<div>
		<h1 class="font-display text-2xl font-bold">Asset Library</h1>
		<p class="text-sm text-[var(--color-muted)]">Selected {ids.length ? ids.length : 'all'} of {store.assets.length} assets. ZIP includes a full manifest and rights summary.</p>
	</div>
	<button onclick={exportZip} disabled={exporting} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{exporting ? 'Packaging…' : 'Export ZIP'}</button>
</div>

{#if notice}
	<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
{/if}

<div class="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
	{#each store.assets as a (a.id)}
		<div class="glass rounded-2xl p-5 perspective-card">
			<div class="h-32 rounded-xl bg-gradient-to-br from-[#0F2418] to-[#07110C] border border-[var(--color-line)] grid place-items-center text-[var(--color-muted)] text-xs mb-3">
				{a.type.toUpperCase()} · {a.format}
			</div>
			<div class="flex items-start justify-between gap-2">
				<label class="flex items-start gap-2 font-medium text-sm truncate cursor-pointer">
					<input type="checkbox" checked={!!selected[a.id]} onchange={(e) => (selected[a.id] = e.currentTarget.checked)} class="mt-0.5 accent-[#36D65C]" />
					<span class="truncate">{a.name}</span>
				</label>
				{#if a.duration}<span class="text-xs text-[var(--color-muted)] shrink-0">{a.duration}</span>{/if}
			</div>
			<div class="flex items-center justify-between mt-3 text-xs">
				<span class="px-2 py-0.5 rounded-full border border-[var(--color-line)] text-[var(--color-muted)]">{a.status}</span>
				{#if a.status === 'approved'}
					<button onclick={() => setAssetStatus(a.id, 'rejected')} class="text-red-300 hover:underline">Revoke</button>
				{:else if a.status !== 'rejected'}
					<button onclick={() => setAssetStatus(a.id, 'approved')} class="text-[#36D65C] hover:underline">Approve</button>
				{:else}
					<button onclick={() => setAssetStatus(a.id, 'qc_pending')} class="text-[#36D65C] hover:underline">Restore</button>
				{/if}
			</div>
		</div>
	{/each}
</div>
