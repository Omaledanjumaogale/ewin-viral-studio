<script lang="ts">
	import { onMount } from 'svelte';

	let health = $state<any>(null);
	let query = $state('');
	let platforms = $state<string[]>(['reddit', 'youtube', 'tiktok']);
	let running = $state(false);
	let result = $state<any>(null);
	let error = $state('');

	async function loadHealth() {
		try {
			const res = await fetch('/api/monid/health');
			health = await res.json();
		} catch (e) {
			error = e instanceof Error ? e.message : 'Health check failed.';
		}
	}

	async function runResearch() {
		if (!query.trim()) return;
		running = true;
		error = '';
		result = null;
		try {
			const res = await fetch('/api/monid/research', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ query, platforms })
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
			result = data;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Research failed.';
		} finally {
			running = false;
		}
	}

	function toggle(p: string) {
		platforms = platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p];
	}

	onMount(loadHealth);
</script>

<svelte:head>
	<title>Social intelligence | E-WIN Viral Studio</title>
</svelte:head>

<main class="mx-auto max-w-5xl p-6 space-y-6">
	<h1 class="text-2xl font-bold">Social intelligence (Monid)</h1>
	<p class="text-sm opacity-80">
		Read-only public data from Reddit, TikTok and YouTube via Monid free endpoints. Publishing stays in your existing publishing flow.
	</p>

	<section class="rounded border p-4 space-y-2">
		<h2 class="font-semibold">Integration health</h2>
		{#if health}
			<ul class="text-sm space-y-1">
				<li>Configured: {health.configured ? 'yes' : 'no (set MONID_API_KEY server-side)'}</li>
				<li>Free-only enforced: {health.freeOnly}</li>
				<li>Allowlisted endpoints: {health.allowlistSize}</li>
				<li>Quota (hour/day): {health.quota?.hourlyUsed}/{health.quota?.hourlyLimit} · {health.quota?.dailyUsed}/{health.quota?.dailyLimit}</li>
				<li>Reset (UTC): {health.quota?.resetAtUtc}</li>
			</ul>
			{#if health.lastError}<p class="text-red-500 text-sm">{health.lastError}</p>{/if}
		{:else}
			<p class="text-sm">Loading…</p>
		{/if}
	</section>

	<section class="rounded border p-4 space-y-3">
		<h2 class="font-semibold">Cross-platform research</h2>
		<input class="w-full border rounded px-3 py-2" placeholder="Topic, product, brand or question" bind:value={query} />
		<div class="flex gap-2 flex-wrap">
			{#each ['reddit', 'youtube', 'tiktok'] as p}
				<button
					class="px-3 py-1 rounded border {platforms.includes(p) ? 'bg-black text-white' : ''}"
					onclick={() => toggle(p)}>{p}</button>
			{/each}
		</div>
		<button class="px-4 py-2 rounded bg-black text-white disabled:opacity-50" disabled={running || !query.trim()} onclick={runResearch}>
			{running ? 'Running…' : 'Run research'}
		</button>
		{#if error}<p class="text-red-500 text-sm">{error}</p>{/if}
	</section>

	{#if result}
		<section class="rounded border p-4 space-y-3">
			<h2 class="font-semibold">Results</h2>
			<p class="text-sm">{result.run?.summary}</p>
			{#if result.errors?.length}
				<div class="text-sm text-red-500">
					{#each result.errors as e}<div>{e.platform}: {e.error}</div>{/each}
				</div>
			{/if}
			<div class="space-y-2">
				{#each result.sources ?? [] as s}
					<div class="border rounded p-2 text-sm">
						<div class="font-medium">{s.source?.title ?? '(untitled)'}</div>
						<div class="opacity-70">{s.platform} · {s.source?.author ?? ''} · {s.source?.publishedAt ?? ''}</div>
						{#if s.source?.url}<a class="underline" href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.url}</a>{/if}
					</div>
				{/each}
			</div>
		</section>
	{/if}
</main>