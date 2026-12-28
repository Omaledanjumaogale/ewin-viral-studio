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
				<div class="flex f