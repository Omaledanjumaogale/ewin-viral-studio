<script lang="ts">
	import Scene3D from '#lib/components/Scene3D.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Super Admin Login · E-WIN Viral Studio</title>
</svelte:head>

<main class="min-h-screen grid lg:grid-cols-2">
	<div class="relative hidden lg:block overflow-hidden border-r border-[var(--color-line)]">
		<div class="absolute inset-0 opacity-60"><Scene3D /></div>
		<div class="relative z-10 h-full flex flex-col justify-between p-10">
			<div class="flex items-center gap-3">
				<div class="h-11 w-11 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C] shadow-lg shadow-green-500/20">EW</div>
				<div>
					<div class="font-display font-semibold text-lg leading-tight">Viral Studio</div>
					<div class="text-xs text-[var(--color-muted)]">E-WIN Creator OS</div>
				</div>
			</div>
			<div class="max-w-md">
				<h1 class="font-display text-4xl font-bold leading-tight">Administration <span class="text-gradient">Console</span></h1>
				<p class="mt-4 text-sm text-[var(--color-muted)] leading-relaxed">
					Govern organizations, users, roles, brand profiles, quotas, integrations and audit history. Access is restricted to the super administrator.
				</p>
			</div>
			<div class="text-xs text-[var(--color-muted)]">Skills-first · Model-agnostic · Rights-aware</div>
		</div>
	</div>

	<div class="flex items-center justify-center p-4 sm:p-6">
		<div class="w-full max-w-md glass-strong rounded-2xl p-5 sm:p-8">
			<div class="lg:hidden flex items-center gap-3 mb-6">
				<div class="h-10 w-10 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] grid place-items-center font-display font-bold text-[#07110C]">EW</div>
				<span class="font-display font-semibold">E-WIN Viral Studio</span>
			</div>
			<h2 class="font-display text-2xl font-bold">Super admin sign in</h2>
			<p class="text-sm text-[var(--color-muted)] mt-1">Use your super administrator credentials to open the console.</p>

			{#if form?.error}
				<div role="alert" class="mt-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{form.error}</div>
			{/if}

			<form method="POST" class="mt-6 space-y-4">
				<div>
					<label for="email" class="text-xs text-[var(--color-muted)] mb-1 block">Email</label>
					<input id="email" name="email" type="email" autocomplete="username" required value={form?.email ?? ''} placeholder="admin@ewin.example" class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[#36D65C]/60" />
				</div>
				<div>
					<label for="password" class="text-xs text-[var(--color-muted)] mb-1 block">Password</label>
					<input id="password" name="password" type="password" autocomplete="current-password" required class="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm focus:outline-none focus:border-[#36D65C]/60" />
				</div>
				<button type="submit" class="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Sign in to console</button>
			</form>

			<div class="mt-6 text-xs text-[var(--color-muted)] flex items-center justify-between">
				<a href="/" class="hover:text-[#36D65C]">← Back to Studio</a>
				<span>Protected area</span>
			</div>
		</div>
	</div>
</main>
