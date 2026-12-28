<script lang="ts">
	import { useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { saveSession, errorMessage, NG_COUNTRIES, currencyForCountry } from '#lib/marketplace';

	const api = anyApi;

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let org = $state('');
	let country = $state('Nigeria');
	let accountType = $state<'client' | 'creator' | 'staff'>('client');
	const currency = $derived(currencyForCountry(country));
	let error = $state('');
	let loading = $state(false);

	const signup = useAction(api.auth.signup);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		loading = true;
		try {
			const result = await signup({
				name,
				email,
				password,
				org: accountType === 'client' ? 'Client' : accountType === 'staff' ? 'E-WIN HQ' : org || 'E-WIN Creator',
				accountType,
				country
			});
			if (result?.pending) {
				error = 'Staff account created. A super admin must approve it before you can sign in.';
				return;
			}
			if (result?.token && result.user) {
				saveSession(result.token, result.user);
				window.location.href = result.user.role === 'super_admin' ? '/admin' : result.user.role === 'staff' ? '/studio' : '/workspace';
			} else {
				window.location.href = '/login';
			}
		} catch (err) {
			error = errorMessage(err, 'Sign up failed. Try again.');
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head><title>Create account · E-WIN Viral Studio</title></svelte:head>

<main class="min-h-screen flex items-center justify-center p-4">
	<form onsubmit={submit} class="w-full max-w-md glass-strong rounded-2xl p-8 space-y-4" novalidate>
		<div class="flex items-center gap-3 mb-2">
			<div class="h-10 w-10 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C]">EW</div>
			<span class="font-display font-semibold">E-WIN Viral Studio</span>
		</div>
		<h1 class="font-display text-2xl font-bold">Create your workspace account</h1>
		<p class="text-sm text-[var(--color-muted)]">Join E-WIN Viral Studio. Clients join free. Creators sell with a monthly subscription: ₦10,000 in Nigeria or $10 outside Nigeria.</p>
		<fieldset class="space-y-2">
			<legend class="text-xs text-[var(--color-muted)] mb-1">Account type</legend>
			<label class="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="radio" name="accountType" value="client" bind:group={accountType} class="mt-1 accent-[#36D65C]" />
				<span><span class="block text-sm font-medium">Client — free</span><span class="block text-xs text-[var(--color-muted)]">Browse the marketplace, order offers, approve content and pay creators.</span></span>
			</label>
			<label class="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="radio" name="accountType" value="creator" bind:group={accountType} class="mt-1 accent-[#36D65C]" />
				<span><span class="block text-sm font-medium">Creator / business — ₦10,000 or $10 per month</span><span class="block text-xs text-[var(--color-muted)]">Publish brands, upload material, set prices and earn 75% of every order. Billing follows your country.</span></span>
			</label>
			<label class="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="radio" name="accountType" value="staff" bind:group={accountType} class="mt-1 accent-[#36D65C]" />
				<span><span class="block text-sm font-medium">E-WIN staff (requires super admin approval)</span><span class="block text-xs text-[var(--color-muted)]">Access the internal E-WIN workspace. Your login stays pending until a super admin approves it.</span></span>
			</label>
		</fieldset>
		{#if error}<div role="alert" class="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
		<div>
			<label for="name" class="text-xs text-[var(--color-muted)] mb-1 block">Full name</label>
			<input id="name" bind:value={name} required autocomplete="name" class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<div>
			<label for="email" class="text-xs text-[var(--color-muted)] mb-1 block">Email</label>
			<input id="email" type="email" bind:value={email} required autocomplete="email" class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<div>
			<label for="password" class="text-xs text-[var(--color-muted)] mb-1 block">Password (8+ chars)</label>
			<input id="password" type="password" bind:value={password} required minlength="8" autocomplete="new-password" class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
		</div>
		<div>
			<label for="country" class="text-xs text-[var(--color-muted)] mb-1 block">Country (sets your billing currency)</label>
			<select id="country" bind:value={country} class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
				{#each NG_COUNTRIES as item}<option value={item}>{item}</option>{/each}
			</select>
			<p class="text-xs text-[var(--color-muted)] mt-1">Payments use Naira in Nigeria and US Dollars outside Nigeria. Billing currency: <strong class="text-[#36D65C]">{currency === 'USD' ? 'USD ($)' : 'NGN (₦)'}</strong>.</p>
		</div>
		{#if accountType === 'creator'}
			<div>
				<label for="org" class="text-xs text-[var(--color-muted)] mb-1 block">Brand / business / organization</label>
				<input id="org" bind:value={org} placeholder="e.g. Ada Fashion House" class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm" />
			</div>
		{/if}
		<button type="submit" disabled={loading} class="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{loading ? 'Creating…' : 'Create account'}</button>
		<p class="text-xs text-[var(--color-muted)] text-center">Already have an account? <a href="/login" class="text-[#36D65C] hover:underline">Sign in</a></p>
		<p class="text-xs text-[var(--color-muted)] text-center">Your account is part of the E-WIN ecosystem. Link it to your <a href="https://ewinproject.org/register" target="_blank" rel="noreferrer" class="text-[#36D65C] hover:underline">E-WIN Hub account ↗</a> after signup.</p>
		<p class="text-xs text-[var(--color-muted)] text-center"><a href="/" class="hover:text-[#36D65C]">← Back to home</a></p>
	</form>
</main>
