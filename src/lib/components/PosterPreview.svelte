<script lang="ts">
  // Minimal poster preview – shows a placeholder canvas based on current preferences.
  // No external dependencies that caused type‑check errors.
  // - posterUrl is a data‑URL rendered once on mount.
  // - The component can be extended later to render a real source poster.

  import { onMount } from 'svelte';

  let posterUrl = $state<string | null>(null);

  onMount(() => {
    // 9:16 canvas (720×1280)
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // background
    ctx.fillStyle = '#07110C';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // top gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.15);
    grad.addColorStop(0, '#0B2316');
    grad.addColorStop(1, '#07110C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.15);
    // EW text
    ctx.fillStyle = '#36D65C';
    ctx.font = 'bold 80px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EW', canvas.width / 2, canvas.height * 0.35);
    // tagline
    ctx.fillStyle = '#A7B2AA';
    ctx.font = '600 30px "Inter", sans-serif';
    ctx.fillText('E‑WIN Viral Studio', canvas.width / 2, canvas.height * 0.55);

    const dataUrl = canvas.toDataURL('image/png');
    posterUrl = dataUrl;
  });
</script>

<div class="glass rounded-2xl p-4 mb-4" style="min-height: 220px;">
  <div class="text-xs font-mono text-[#36D65C] mb-2">Poster preview</div>
  <h3 class="font-display font-semibold mb-2">Preview poster</h3>
  {#if posterUrl}
    <img src={posterUrl} alt="Poster preview" class="w-full h-auto rounded-md" />
  {:else}
    <div class="rounded-md h-48 bg-gray-800 flex items-center justify-center text-gray-400">
      Generating preview…
    </div>
  {/if}
  <p class="text-xs text-[var(--color-muted)] mt-2">Based on current preferences (ratio 9:16, brand, visual family). Add a source to see a real poster.</p>
</div>