<script lang="ts">
	import { useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	const api = anyApi;

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let org = $state('E-WIN HQ');
	let error = $state('');
	let loading = $state(false);

	const signup = useAction(api.auth.signup);
	const login = useAction(api.auth.login);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		loading = true;
		try {
			await signup({ name, email, password, org });
			// auto-login
			const user = await login({ email, password });
			if (user) {
				localStorage.setItem('ewin_user', JSON.stringify(user));
				window.location.href = '/workspace';
			} else {
				window.location.href = '/login';
			}
		} catch (err) {
			error = err instanceof Error ? err.message : 'Signup failed';
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head><title>Create account · E-WIN Viral Studio</title></svelte:head>

<main class="min-h-screen flex items-center justify-center p-4">
	<form onsubmit={submit} class="w-full max-w-md glass-strong rounded-2xl p-8 space-y-4">
		<h1 class="font-display text-2xl font-bold">Create your workspace account</h1>
		<p class="text-sm text-[var(--color-muted)]">Join E-WIN Viral Studio for your brand or business.</p>
		{#if error}<div role="alert" class="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
		<div>
			<label for="name" class="text-xs text-[var(--color-muted)] mb-1 block">Full name</label>
			<input id="name" bind:value={name} required class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<div>
			<label for="email" class="text-xs text-[var(--color-muted)] mb-1 block">Email</label>
			<input id="email" type="email" bind:value={email} required class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<div>
			<label for="password" class="text-xs text-[var(--color-muted)] mb-1 block">Password (8+ chars)</label>
			<input id="password" type="password" bind:value={password} required minlength="8" class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<div>
			<label for="org" class="text-xs text-[var(--color-muted)] mb-1 block">Organization / brand</label>
			<input id="org" bind:value={org} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<button type="submit" disabled={loading} class="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{loading ? 'Creating…' : 'Create account'}</button>
		<p class="text-xs text-[var(--color-muted)] text-center">Already have an account? <a href="/login" class="text-[#36D65C] hover:underline">Sign in</a></p>
	</form>
</main>