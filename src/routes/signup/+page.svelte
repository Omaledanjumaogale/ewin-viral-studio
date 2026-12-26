<script lang="ts">
	import { useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	const api = anyApi;

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let org = $state('E-WIN HQ');
	let accountType = $state<'client' | 'creator'>('client');
	let error = $state('');
	let loading = $state(false);

	const signup = useAction(api.auth.signup);
	const login = useAction(api.auth.login);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		loading = true;
		try {
			await signup({ name, email, password, org: accountType === 'client' ? 'Client' : org, accountType });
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
		<p class="text-sm text-[var(--color-muted)]">Join E-WIN Viral Studio. Clients join free. Creators sell with a ₦10,000 monthly subscription.</p>
		<fieldset class="space-y-2">
			<legend class="text-xs text-[var(--color-muted)] mb-1">Account type</legend>
			<label class="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="radio" name="accountType" value="client" bind:group={accountType} class="mt-1 accent-[#36D65C]" />
				<span><span class="block text-sm font-medium">Client — free</span><span class="block text-xs text-[var(--color-muted)]">Browse the marketplace, order offers, approve content and pay creators.</span></span>
			</label>
			<label class="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="radio" name="accountType" value="creator" bind:group={accountType} class="mt-1 accent-[#36D65C]" />
				<span><span class="block text-sm font-medium">Creator / business — ₦10,000 per month</span><span class="block text-xs text-[var(--color-muted)]">Publish brands, upload material, set prices and earn 75% of every order.</span></span>
			</label>
		</fieldset>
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
		{#if accountType === 'creator'}
			<div>
				<label for="org" class="text-xs text-[var(--color-muted)] mb-1 block">Organization / brand</label>
				<input id="org" bind:value={org} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
			</div>
		{/if}
		<button type="submit" disabled={loading} class="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{loading ? 'Creating…' : 'Create account'}</button>
		<p class="text-xs text-[var(--color-muted)] text-center">Already have an account? <a href="/login" class="text-[#36D65C] hover:underline">Sign in</a></p>
	</form>
</main>