<script lang="ts">
  // Real-time poster preview: shows the poster stored for the first selected source.
  // If no source is selected (or it has no poster), a clear placeholder is shown.
  import { store } from '#lib/state.svelte';
  import { getBlob } from '#lib/media';

  const selectedSource = $derived(
    store.sources.find((s) => s.id === store.preferences.selectedSourceIds[0]) ?? null
  );
  const posterBlobId = $derived(selectedSource?.posterBlobId ?? null);

  let posterUrl = $state<string | null>(null);
  let loading = $state(false);

  $effect(() => {
    const blobId = posterBlobId;
    let cancelled = false;
    let url: string | null = null;
    if (!blobId) {
      posterUrl = null;
      loading = false;
      return;
    }
    loading = true;
    getBlob(blobId)
      .then((blob) => {
        if (cancelled) return;
        url = blob ? URL.createObjectURL(blob) : null;
        posterUrl = url;
      })
      .catch(() => {
        if (!cancelled) posterUrl = null;
      })
      .finally(() => {
        if (!cancelled) loading = false;
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  });
</script>

<div class="glass rounded-2xl p-4 sm:p-5 mt-4" style="min-height: 220px;">
  <div class="text-xs font-mono text-[#36D65C] mb-2">Poster preview</div>
  <h3 class="font-display font-semibold mb-2">Preview poster</h3>
  {#if posterUrl}
    <img src={posterUrl} alt="Poster preview for {selectedSource?.title ?? 'selected source'}" class="w-full h-auto rounded-md" />
  {:else}
    <div class="rounded-md h-48 bg-white/5 border border-[var(--color-line)] flex items-center justify-center text-sm text-[var(--color-muted)] px-4 text-center">
      {#if loading}
        Loading poster…
      {:else if selectedSource}
        This source has no poster yet. Upload a video or image to see its poster.
      {:else}
        No source selected. Tick a source in the library to preview its poster.
      {/if}
    </div>
  {/if}
  <p class="text-xs text-[var(--color-muted)] mt-2">
    Based on the first selected source.
  </p>
</div>
