<script lang="ts">
	import { useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	const api = anyApi;

	let email = $state('');
	let password = $state('');
	let error = $state('');
	let loading = $state(false);

	const login = useAction(api.auth.login);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		loading = true;
		try {
			const user = await login({ email, password });
			if (!user) {
				error = 'Invalid email or password';
				return;
			}
			localStorage.setItem('ewin_user', JSON.stringify(user));
			window.location.href = '/workspace';
		} catch (err) {
			error = err instanceof Error ? err.message : 'Login failed';
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head><title>Sign in · E-WIN Viral Studio</title></svelte:head>

<main class="min-h-screen flex items-center justify-center p-4">
	<form onsubmit={submit} class="w-full max-w-md glass-strong rounded-2xl p-8 space-y-4">
		<h1 class="font-display text-2xl font-bold">Sign in to your workspace</h1>
		<p class="text-sm text-[var(--color-muted)]">Access your brands, campaigns and content.</p>
		{#if error}<div role="alert" class="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
		<div>
			<label for="email" class="text-xs text-[var(--color-muted)] mb-1 block">Email</label>
			<input id="email" type="email" bind:value={email} required class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<div>
			<label for="password" class="text-xs text-[var(--color-muted)] mb-1 block">Password</label>
			<input id="password" type="password" bind:value={password} required class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<button type="submit" disabled={loading} class="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{loading ? 'Signing in…' : 'Sign in'}</button>
		<p class="text-xs text-[var(--color-muted)] text-center">No account? <a href="/signup" class="text-[#36D65C] hover:underline">Create one</a></p>
		<p class="text-xs text-[var(--color-muted)] text-center"><a href="/" class="hover:text-[#36D65C]">← Back to home</a></p>
	</form>
</main>
