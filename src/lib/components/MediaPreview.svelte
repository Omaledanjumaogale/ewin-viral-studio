<script lang="ts">
	import { getBlob } from '#lib/media';

	let {
		blobId,
		type = 'image',
		label = '',
		controls = false,
		class: className = ''
	}: { blobId?: string; type?: string; label?: string; controls?: boolean; class?: string } = $props();

	let url = $state('');
	let text = $state('');
	let failed = $state(false);

	$effect(() => {
		const id = blobId;
		const kind = type;
		let cancelled = false;
		let created = '';
		url = '';
		text = '';
		failed = false;
		if (!id) return;
		getBlob(id).then(async (blob) => {
			if (cancelled) return;
			if (!blob) {
				failed = true;
				return;
			}
			if (kind === 'article' || kind === 'caption') {
				text = (await blob.text()).slice(0, 700);
				if (!text) failed = true;
				return;
			}
			created = URL.createObjectURL(blob);
			url = created;
		});
		return () => {
			cancelled = true;
			if (created) URL.revokeObjectURL(created);
		};
	});
</script>

{#if url && type === 'video'}
	<video src={url} {controls} muted playsinline class="w-full h-full object-contain {className}"></video>
{:else if url && type === 'image'}
	<img src={url} alt={label || 'Rendered output'} class="w-full h-full object-contain {className}" />
{:else if type === 'article' || type === 'caption'}
	{#if text}
		<pre class="w-full h-full overflow-auto text-[11px] leading-relaxed whitespace-pre-wrap p-3 text-left text-[var(--color-muted)] {className}">{text}</pre>
	{:else}
		<div class="w-full h-full grid place-items-center text-xs text-[var(--color-muted)] {className}">{failed ? 'Text file not found in this browser.' : 'Loading preview…'}</div>
	{/if}
{:else}
	<div class="w-full h-full grid place-items-center text-xs text-[var(--color-muted)] {className}">
		{failed ? 'File data is not stored in this browser.' : 'Loading preview…'}
	</div>
{/if}
