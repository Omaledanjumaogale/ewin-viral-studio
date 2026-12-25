<script lang="ts">
	import {
		notifier,
		dismissNotification,
		dismissAllNotifications,
		requestNotificationPermission,
		dismissNotificationPrompt
	} from '#lib/notify.svelte';
	import { pwa, promptInstall, dismissInstallPrompt, applyUpdate } from '#lib/pwa.svelte';

	const icon: Record<string, string> = { success: '✓', error: '✕', warning: '!', info: 'i' };
	const tone: Record<string, string> = {
		success: 'border-[#36D65C]/45 bg-[#0B8F45]/25',
		error: 'border-red-500/50 bg-red-500/15',
		warning: 'border-yellow-500/50 bg-yellow-500/15',
		info: 'border-[var(--color-line)] bg-white/10'
	};
	const iconTone: Record<string, string> = {
		success: 'bg-[#0B8F45]/40 text-[#36D65C] border-[#36D65C]/40',
		error: 'bg-red-500/25 text-red-200 border-red-500/50',
		warning: 'bg-yellow-500/20 text-yellow-200 border-yellow-500/50',
		info: 'bg-white/10 text-[#EAF5EE] border-[var(--color-line)]'
	};

	async function enableAlerts() {
		dismissNotificationPrompt();
		await requestNotificationPermission();
	}
</script>

<div
	class="fixed z-[80] left-3 right-3 sm:left-auto sm:right-4 sm:w-[390px] bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-2 pointer-events-none max-h-[calc(100dvh-1.5rem)] overflow-y-auto scrollbar-thin"
	aria-live="polite"
>
	{#if !pwa.online}
		<div class="pointer-events-auto rounded-xl border border-yellow-500/50 bg-[#2a230b] px-4 py-2.5 text-sm text-yellow-100 shadow-xl flex items-center gap-2" role="status">
			<span aria-hidden="true">⚡</span>
			<span class="flex-1">You are offline. Saved pages still open.</span>
		</div>
	{/if}

	{#if pwa.updateReady}
		<div class="pointer-events-auto glass-strong rounded-xl p-3 shadow-xl flex items-start gap-3 text-sm">
			<span class="grid place-items-center h-7 w-7 shrink-0 rounded-full border border-[#36D65C]/40 bg-[#0B8F45]/40 text-[#36D65C] text-xs" aria-hidden="true">↻</span>
			<div class="min-w-0 flex-1">
				<div class="font-display font-semibold">New version ready</div>
				<div class="text-xs text-[var(--color-muted)] mt-0.5">Reload to use the newest build.</div>
				<button type="button" onclick={applyUpdate} class="mt-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs">Reload app</button>
			</div>
		</div>
	{/if}

	{#if notifier.items.length > 0}
		<div class="flex flex-col gap-2">
			{#each notifier.items as n (n.id)}
				<article
					role={n.kind === 'error' ? 'alert' : 'status'}
					class="pointer-events-auto glass-strong rounded-xl border p-3 shadow-2xl flex items-start gap-3 {tone[n.kind]}"
				>
					<span class="grid place-items-center h-7 w-7 shrink-0 rounded-full border text-xs font-bold {iconTone[n.kind]}" aria-hidden="true">{icon[n.kind]}</span>
					<div class="min-w-0 flex-1">
						<div class="font-display font-semibold text-sm">{n.title}</div>
						{#if n.message}<p class="text-xs text-[var(--color-muted)] mt-0.5 break-words leading-relaxed">{n.message}</p>{/if}
						{#if n.action}
							{#if n.action.href}
								<a
									href={n.action.href}
									onclick={() => {
										n.action?.onClick?.();
										dismissNotification(n.id);
									}}
									class="inline-flex mt-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs"
									>{n.action.label}</a
								>
							{:else}
								<button
									type="button"
									onclick={() => {
										n.action?.onClick?.();
										dismissNotification(n.id);
									}}
									class="inline-flex mt-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs"
									>{n.action.label}</button
								>
							{/if}
						{/if}
					</div>
					<button
						type="button"
						onclick={() => dismissNotification(n.id)}
						class="shrink-0 -m-1 p-1 text-[var(--color-muted)] hover:text-[#EAF5EE] rounded-lg"
						aria-label="Dismiss popup: {n.title}">✕</button
					>
				</article>
			{/each}
			{#if notifier.items.length > 1}
				<button
					type="button"
					onclick={dismissAllNotifications}
					class="pointer-events-auto self-end px-3 py-1 rounded-lg glass text-xs text-[var(--color-muted)] hover:text-[#EAF5EE]"
					>Clear all popups</button
				>
			{/if}
		</div>
	{/if}

	{#if notifier.permission === 'default' && !notifier.asked}
		<div class="pointer-events-auto glass-strong rounded-xl p-4 shadow-xl" role="dialog" aria-label="Turn on popup alerts">
			<div class="flex items-start gap-3">
				<span class="grid place-items-center h-8 w-8 shrink-0 rounded-full border border-[#36D65C]/40 bg-[#0B8F45]/30 text-[#36D65C]" aria-hidden="true">🔔</span>
				<div class="min-w-0 flex-1">
					<div class="font-display font-semibold text-sm">Turn on popup alerts</div>
					<p class="text-xs text-[var(--color-muted)] mt-1 leading-relaxed">
						Get a popup when a production run finishes or fails, even when this tab is in the background.
					</p>
					<div class="mt-3 flex flex-wrap gap-2">
						<button type="button" onclick={enableAlerts} class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs">Enable alerts</button>
						<button type="button" onclick={dismissNotificationPrompt} class="px-3 py-1.5 rounded-lg glass text-xs text-[var(--color-muted)] hover:text-[#EAF5EE]">Not now</button>
					</div>
				</div>
			</div>
		</div>
	{/if}

	{#if !pwa.installed && !pwa.installDismissed && (pwa.installAvailable || pwa.iosHint)}
		<div class="pointer-events-auto glass-strong rounded-xl p-4 shadow-xl" role="dialog" aria-label="Install the app">
			<div class="flex items-start gap-3">
				<span class="grid place-items-center h-8 w-8 shrink-0 rounded-xl bg-gradient-to-br from-[#36D65C] to-[#0B8F45] font-display font-bold text-[#07110C] text-xs" aria-hidden="true">EW</span>
				<div class="min-w-0 flex-1">
					<div class="font-display font-semibold text-sm">Install E-WIN Viral Studio</div>
					{#if pwa.installAvailable}
						<p class="text-xs text-[var(--color-muted)] mt-1 leading-relaxed">Add the app to your home screen. It opens full screen and keeps working offline.</p>
						<div class="mt-3 flex flex-wrap gap-2">
							<button type="button" onclick={promptInstall} class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs">Install app</button>
							<button type="button" onclick={dismissInstallPrompt} class="px-3 py-1.5 rounded-lg glass text-xs text-[var(--color-muted)] hover:text-[#EAF5EE]">Not now</button>
						</div>
					{:else}
						<p class="text-xs text-[var(--color-muted)] mt-1 leading-relaxed">On iPhone or iPad: tap the Share button in Safari, then choose <strong>Add to Home Screen</strong>.</p>
						<div class="mt-3">
							<button type="button" onclick={dismissInstallPrompt} class="px-3 py-1.5 rounded-lg glass text-xs text-[var(--color-muted)] hover:text-[#EAF5EE]">Got it</button>
						</div>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</div>
