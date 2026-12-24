<script lang="ts">
  // Real‑time poster preview – shows the poster stored for the first selected source.
  // If no source is selected (or has no poster), a placeholder box is shown.
  import { store } from '#lib/state.svelte';
  import { getBlob } from '#lib/media';

  // Derive the first selected source ID
  const selectedSourceId = $derived(store.preferences.selectedSourceIds[0] ?? null);

  // Find that source (if any)
  const selectedSource = $derived(store.sources.find((s) => s.id === selectedSourceId) ?? null);

  // Get the stored poster blob ID for that source
  const posterBlobId = $derived(selectedSource?.posterBlobId ?? null);

  // Load the blob whenever the posterBlobId changes
  let posterUrl = $state<string | null>(null);
  $effect(() => {
    const blobId = posterBlobId;
    if (blobId) {
      getBlob(blobId).then((blob) => {
        posterUrl = blob ? URL.createObjectURL(blob) : null;
      });
    } else {
      posterUrl = null;
    }
  });
</script>

<div class="glass rounded-2xl p-4 mb-4" style="min-height: 220px;">
  <div class="text-xs font-mono text-[#36D65C] mb-2">Poster preview</div>
  <h3 class="font-display font-semibold mb-2">Preview poster</h3>
  {#if posterUrl}
    <img src={posterUrl} alt="Poster preview" class="w-full h-auto rounded-md" />
  {:else}
    <div class="rounded-md h-48 bg-gray-800 flex items-center justify-center text-gray-400">
      {selectedSourceId ? 'Loading…' : 'No source selected – preview unavailable until a source is added.'}
    </div>
  {/if}
  <p class="text-xs text-[var(--color-muted)] mt-2">
    Based on the first selected source.
  </p>
</div>
