<script lang="ts">
	import { store, addSource, setSourceRights } from '#lib/state.svelte';
	import type { Source } from '#lib/data';
	const rightsColor: Record<string, string> = {
		cleared: 'bg-[#0B8F45]/20 text-[#36D65C] border-[#36D65C]/30',
		pending_review: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30',
		restricted: 'bg-red-500/10 text-red-300 border-red-500/30',
		unknown: 'bg-gray-500/10 text-gray-300 border-gray-500/30',
		expired: 'bg-orange-500/10 text-orange-300 border-orange-500/30'
	};
	const rightsOptions: Source['rights'][] = ['cleared', 'pending_review', 'restricted', 'unknown', 'expired'];
	let url = $state('');
	let platform = $state('YouTube');
	let uploadType = $state<'upload' | 'url' | 'licensed'>('upload');
	let notice = $state('');

	function addUrl(e: SubmitEvent) {
		e.preventDefault();
		const value = url.trim();
		if (!value) return;
		if (!/^https?:\/\/\S+\.\S+/.test(value) && !/\S+\.\S+/.test(value)) {
			notice = 'Enter a valid URL.';
			return;
		}
		addSource({ title: value, type: 'url', platform, rights: 'pending_review' });
		url = '';
		notice = 'Source added. Rights start as pending_review until cleared.';
	}

	function onUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		addSource({ title: `Uploaded: ${file.name}`, type: uploadType, platform: uploadType === 'licensed' ? 'Library' : 'Upload', rights: 'pending_review' });
		notice = `Added ${file.name}. Confirm rights before production.`;
		input.value = '';
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3 mb-6">
	<h1 class="font-display text-2xl font-bold">Source Library</h1>
	<div class="text-xs text-[var(--color-muted)]">{store.sources.length} sources · {store.sources.filter((s) => s.rights === 'cleared').length} cleared</div>
</div>

{#if notice}
	<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
{/if}

<div class="grid lg:grid-cols-2 gap-4 mb-6">
	<form class="glass rounded-2xl p-5 flex flex-col sm:flex-row gap-2" onsubmit={addUrl}>
		<div class="flex-1">
			<label for="src-url" class="text-xs text-[var(--color-muted)] mb-1 block">Add permitted URL</label>
			<input id="src-url" bind:value={url} placeholder="https://example.com/talk/ai-future" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)]" />
		</div>
		<div>
			<label for="src-platform" class="text-xs text-[var(--color-muted)] mb-1 block">Platform</label>
			<select id="src-platform" bind:value={platform} class="px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
				<option>YouTube</option><option>TikTok</option><option>Instagram</option><option>X</option><option>Web</option>
			</select>
		</div>
		<button type="submit" class="self-end px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Add URL</button>
	</form>
	<div class="glass rounded-2xl p-5">
		<label for="src-file" class="text-xs text-[var(--color-muted)] mb-1 block">Upload owned or licensed media</label>
		<div class="flex flex-col sm:flex-row gap-2">
			<select aria-label="Source kind" bind:value={uploadType} class="px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
				<option value="upload">Owned upload</option>
				<option value="licensed">Licensed library</option>
			</select>
			<input id="src-file" type="file" onchange={onUpload} class="flex-1 text-sm text-[var(--color-muted)] file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-[#0B8F45]/30 file:text-[#36D65C] file:text-sm" />
		</div>
		<p class="text-xs text-[var(--color-muted)] mt-2">Files are registered as metadata records only (demo build). No media leaves this device.</p>
	</div>
</div>

<div class="glass rounded-2xl overflow-x-auto">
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
			{#each store.sources as s (s.id)}
				<tr class="border-t border-[var(--color-line)] hover:bg-white/5">
					<td class="px-5 py-3 max-w-md truncate">{s.title}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.type}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.platform}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.duration}</td>
					<td class="px-5 py-3 text-[var(--color-muted)]">{s.transcript ? 'Yes' : 'No'}</td>
					<td class="px-5 py-3">
						<label class="sr-only" for={'rights-' + s.id}>Rights status for {s.title}</label>
						<select id={'rights-' + s.id} value={s.rights} onchange={(e) => setSourceRights(s.id, (e.currentTarget as HTMLSelectElement).value as Source['rights'])} class="text-xs px-2 py-1 rounded-full border {rightsColor[s.rights]} bg-[#07110C]">
							{#each rightsOptions as r}<option value={r}>{r}</option>{/each}
						</select>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<div class="mt-6 glass rounded-2xl p-5">
	<h2 class="font-display font-semibold mb-2">Rights gate policy</h2>
	<p class="text-sm text-[var(--color-muted)]">Unknown or restricted rights block derivative production. Only <code class="text-[#36D65C]">cleared</code> sources may pass the production rights gate. Rights restrictions propagate to all dependent derivatives and exports.</p>
</div>
