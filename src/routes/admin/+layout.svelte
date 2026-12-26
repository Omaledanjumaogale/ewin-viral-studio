<script lang="ts">
	import { page } from '$app/state';
	let { data, children } = $props();
	const isLogin = $derived(page.url.pathname === '/admin/login');
</script>

{#if isLogin}
	{@render children()}
{:else if data.admin}
	<div class="mb-6 flex flex-wrap items-center justify-between gap-4">
		<div>
			<div class="text-xs uppercase tracking-widest text-[var(--color-muted)]">Administration Console</div>
			<h1 class="font-display text-2xl font-bold mt-1">Welcome, Super Admin</h1>
			<div class="text-xs text-[var(--color-muted)] mt-1">{data.admin.email} · role: {data.admin.role}</div>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<a href="/admin/marketplace" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Marketplace console</a>
			<a href="/workspace" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">My workspace</a>
			<form method="POST" action="/admin/logout">
				<button type="submit" class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/5">Sign out</button>
			</form>
		</div>
	</div>
	{@render children()}
{/if}
