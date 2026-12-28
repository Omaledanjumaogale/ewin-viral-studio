<script lang="ts">
	import { page } from '$app/state';
	import { invalidateAll } from '$app/navigation';
	import { useMutation } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { NG_COUNTRIES, clearSession, roleLabel, currencyForCountry, formatMoney, errorMessage, type SessionUser } from '#lib/marketplace';

	const api = anyApi;
	const user = $derived((page.data.user as SessionUser | null) ?? null);
	const token = $derived(page.data.sessionToken ?? '');

	const logout = useMutation(api.auth.logout);
	const updateProfile = useMutation(api.users.updateProfile);

	let error = $state('');
	let notice = $state('');
	let busy = $state(false);
	// svelte-ignore state_referenced_locally
	let country = $state(user?.country ?? 'Nigeria');
	// svelte-ignore state_referenced_locally
	let hubUserId = $state(user?.hubUserId ?? '');
	const currency = $derived(currencyForCountry(country));

	async function saveProfile(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		notice = '';
		if (!token) return;
		busy = true;
		try {
			await updateProfile({ token, country, hubUserId: hubUserId.trim() });
			await invalidateAll();
			notice = 'Profile saved. Billing currency and hub link are updated.';
		} catch (err) {
			error = errorMessage(err, 'Could not save the profile.');
		} finally {
			busy = false;
		}
	}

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
	<main class="max-w-3xl mx-auto">
		<h1 class="font-display text-2xl font-bold mb-2">Settings</h1>
		<p class="text-sm text-[var(--color-muted)] mb-6">Manage your account, central hub link and billing currency.</p>

		{#if error}<div role="alert" class="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
		{#if notice}<div role="status" class="mb-4 px-4 py-3 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>{/if}

		<div class="glass rounded-2xl p-5 mb-6">
			<h2 class="font-display font-semibold mb-3">Account identity</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Name</dt><dd>{user.name}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Email</dt><dd class="break-all">{user.email}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Role</dt><dd>{roleLabel(user.role)}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Organization</dt><dd>{user.org}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Viral Studio user ID</dt><dd class="font-mono text-xs break-all">{user._id ?? '—'}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">E-WIN Hub user ID</dt><dd class="font-mono text-xs break-all">{user.hubUserId || 'Not linked yet'}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Billing currency</dt><dd>{currency === 'USD' ? 'US Dollar ($)' : 'Nigerian Naira (₦)'}</dd></div>
				<div class="flex flex-wrap justify-between gap-2"><dt class="text-[var(--color-muted)]">Wallet display</dt><dd>{formatMoney(0, currency)}</dd></div>
			</dl>
		</div>

		<form class="glass rounded-2xl p-5 mb-6 space-y-3" onsubmit={saveProfile}>
			<h2 class="font-display font-semibold">Country and central hub link</h2>
			<p class="text-xs text-[var(--color-muted)]">Nigeria pays in Naira. Other countries pay in US Dollars at ₦1,600 per $1. Link your E-WIN Hub user ID so your brands, wallet and Skill Passport stay tied to your central account.</p>
			<div class="grid sm:grid-cols-2 gap-3">
				<div>
					<label for="settings-country" class="text-xs text-[var(--color-muted)] mb-1 block">Country</label>
					<select id="settings-country" bind:value={country} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
						{#each NG_COUNTRIES as item}<option value={item}>{item}</option>{/each}
					</select>
				</div>
				<div>
					<label for="settings-hub" class="text-xs text-[var(--color-muted)] mb-1 block">E-WIN Hub user ID (optional)</label>
					<input id="settings-hub" bind:value={hubUserId} placeholder="Paste your E-WIN Hub user ID" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
				</div>
			</div>
			<div class="flex flex-wrap items-center gap-2">
				<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{busy ? 'Saving…' : 'Save profile'}</button>
				<a href="https://ewinproject.org/hub" target="_blank" rel="noreferrer" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Open E-WIN Hub ↗</a>
				<a href="/passport" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Open Skill Passport</a>
			</div>
		</form>

		<div class="glass rounded-2xl p-5 mb-6">
			<h2 class="font-display font-semibold mb-3">Quick links</h2>
			<div class="flex flex-wrap gap-2">
				<a href="/workspace" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">My workspace</a>
				<a href="/content" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Content library</a>
				<a href="/passport" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Skill Passport</a>
				{#if user.role === 'staff' || user.role === 'super_admin'}
					<a href="/studio" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">E-WIN workspace</a>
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
