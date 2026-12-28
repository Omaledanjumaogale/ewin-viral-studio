<script lang="ts">
	import { page } from '$app/state';
	import { useMutation } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { clearSession, roleLabel, errorMessage, type SessionUser } from '#lib/marketplace';

	const api = anyApi;
	const user = $derived((page.data.user as SessionUser | null) ?? null);
	const token = $derived(page.data.sessionToken ?? '');

	const logout = useMutation(api.auth.logout);

	let error = $state('');
	let busy = $state(false);

	async function signOut() {
		busy = true;
		error = '';
		if (token) {
			try {
				await logout({ token });
			} catch {
				// local session is cleared even if the server call fails
			}
		}
		clearSession();
		window.location.href = '/';
	}
</script>

<svelte:head><title>Settings · E-WIN Viral Studio</title></svelte:head>

{#if user}
	<main class="min-h-screen p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
		<h1 class="font-display text-2xl font-bold mb-2">Settings</h1>
		<p class="text-sm text-[var(--color-muted)] mb-6">Manage your account and session.</p>

		{#if error}<div role="alert" class="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}

		<div class="glass rounded-2xl p-5 mb-6">
			<h2 class="font-display font-semibold mb-3">Account</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Name</dt><dd>{user.name}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Email</dt><dd class="break-all">{user.email}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Role</dt><dd>{roleLabel(user.role)}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Organization</dt><dd>{user.org}</dd></div>
			</dl>
		</div>

		<div class="glass rounded-2xl p-5 mb-6">
			<h2 class="font-display font-semibold mb-3">Quick links</h2>
			<div class="flex flex-wrap gap-2">
				<a href="/workspace" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">My workspace</a>
				{#if user.role === 'staff' || user.role === 'super_admin'}
					<a href="/studio" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">E-WIN studio"</a>
				{/if}
				{#if user.role === 'super_admin'}
						<a href="/admin" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Admin console</a>
				{/if}
				{#if user.role !== 'client'}
						<a href="/sell" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Seller workspace</a>
				{/if}
			</div>
		</div>

		<button
			type="button"
			disabled={busy}
			onclick={signOut}
			class="px-4 py-2 rounded-lg bg-red-500/15 border border-red-500/40 text-red-200 text-sm hover:bg-red-500/25 disabled:opacity-60"
		>
			{busy ? 'Signing out…' : 'Sign out'}
		</button>
	</main>
{/if}