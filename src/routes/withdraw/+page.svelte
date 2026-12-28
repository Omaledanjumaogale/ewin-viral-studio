<script lang="ts">
	import { useQuery, useMutation } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { page } from '$app/state';
	import { formatMoney, toKobo, userCurrency, currencySymbol, statusLabel, statusClass, type SessionUser, errorMessage } from '#lib/marketplace';

	const api = anyApi;
	const user = $derived(page.data.user as SessionUser | null);
	const token = $derived(page.data.sessionToken ?? '');
	const currency = $derived(userCurrency(user));
	const fmt = (kobo: number) => formatMoney(kobo, currency);
	const symbol = $derived(currencySymbol(currency));
	const minAmount = $derived(currency === 'USD' ? 1 : 1000);
	const wallet = useQuery(api.marketplace.wallet, () => (token ? { token } : 'skip'));
	const requestWithdrawal = useMutation(api.marketplace.requestWithdrawal);

	let form = $state({ amount: 1000, bankName: '', accountNumber: '', accountName: '' });
	let error = $state('');
	let notice = $state('');
	let busy = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		notice = '';
		if (!user) return;
		busy = true;
		try {
			await requestWithdrawal({
				token,
				amountKobo: toKobo(Number(form.amount), currency),
				bankName: form.bankName,
				accountNumber: form.accountNumber,
				accountName: form.accountName
			});
			notice = 'Withdrawal requested. The admin will process it to your bank account.';
			form = { amount: minAmount, bankName: '', accountNumber: '', accountName: '' };
		} catch (err) {
			error = errorMessage(err, 'Withdrawal request failed.');
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Wallet &amp; withdrawals · E-WIN Marketplace</title></svelte:head>

<div class="max-w-4xl mx-auto">
	<a href="/sell" class="text-sm text-[var(--color-muted)] hover:text-[#36D65C]">← Back to seller workspace</a>

	{#if !user}
		<div class="mt-4 glass-strong rounded-2xl p-6 max-w-lg">
			<h1 class="font-display text-2xl font-bold">Wallet &amp; withdrawals</h1>
			<p class="text-sm text-[var(--color-muted)] mt-2">Sign in to see your released funds and request a withdrawal.</p>
			<a href="/login" class="inline-flex mt-4 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Sign in</a>
		</div>
	{:else}
		<h1 class="font-display text-2xl font-bold mt-4 mb-2">Wallet &amp; withdrawals</h1>
		<p class="text-sm text-[var(--color-muted)] mb-4">Your ledger records Viral Studio marketplace earnings in {currency === 'USD' ? 'US Dollars' : 'Naira'}. Withdrawals are processed by the admin to your bank account.</p>
		<div class="glass rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3 text-sm">
			<div>
				<div class="font-medium">Central E-WIN Hub wallet</div>
				<div class="text-xs text-[var(--color-muted)] mt-0.5">{wallet.data?.hubLinked ? `Linked to hub user ID ${wallet.data?.hubUserId}` : 'Link your E-WIN Hub user ID in Settings to connect your central wallet identity.'}</div>
			</div>
			<div class="flex flex-wrap gap-2">
				<a href="https://ewinproject.org/wallet" target="_blank" rel="noreferrer" class="px-3 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-xs">Open central wallet ↗</a>
				<a href="/settings" class="px-3 py-2 rounded-lg glass text-xs hover:bg-white/10">{wallet.data?.hubLinked ? 'Hub settings' : 'Link hub ID'}</a>
			</div>
		</div>

		<div class="grid sm:grid-cols-2 gap-4 mb-6">
			<div class="glass rounded-2xl p-5">
				<div class="text-xs text-[var(--color-muted)]">Available to withdraw</div>
				<div class="font-display text-3xl font-bold mt-2 text-gradient">{fmt(wallet.data?.balanceKobo ?? 0)}</div>
				<div class="text-xs text-[var(--color-muted)] mt-1">From approved orders only. Funds release after the client approves delivery.</div>
			</div>
			<div class="glass rounded-2xl p-5">
				<div class="text-xs text-[var(--color-muted)]">Total sales earned</div>
				<div class="font-display text-3xl font-bold mt-2 text-gradient">{fmt(wallet.data?.earnedKobo ?? 0)}</div>
			</div>
		</div>

		{#if error}<div role="alert" class="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
		{#if notice}<div role="status" class="mb-4 px-4 py-3 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>{/if}

		<form class="glass rounded-2xl p-5 space-y-3 mb-6" onsubmit={submit}>
			<h2 class="font-display font-semibold">Request a withdrawal</h2>
			<div class="grid sm:grid-cols-2 gap-3">
				<div>
					<label for="wd-amount" class="text-xs text-[var(--color-muted)] mb-1 block">Amount in {currency === 'USD' ? 'US Dollars' : 'Naira'} (min {symbol}{minAmount.toLocaleString()})</label>
					<input id="wd-amount" type="number" min={minAmount} step={currency === 'USD' ? 1 : 100} bind:value={form.amount} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
				</div>
				<div>
					<label for="wd-bank" class="text-xs text-[var(--color-muted)] mb-1 block">Bank name</label>
					<input id="wd-bank" bind:value={form.bankName} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
				</div>
				<div>
					<label for="wd-number" class="text-xs text-[var(--color-muted)] mb-1 block">Account number</label>
					<input id="wd-number" bind:value={form.accountNumber} required inputmode="numeric" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
				</div>
				<div>
					<label for="wd-name" class="text-xs text-[var(--color-muted)] mb-1 block">Account name</label>
					<input id="wd-name" bind:value={form.accountName} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
				</div>
			</div>
			<button type="submit" disabled={busy} class="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">
				{busy ? 'Sending…' : 'Request withdrawal'}
			</button>
		</form>

		<section class="mb-6">
			<h2 class="font-display font-semibold mb-3">Withdrawal requests</h2>
			{#if (wallet.data?.withdrawals ?? []).length === 0}
				<p class="text-sm text-[var(--color-muted)]">No withdrawal requests yet.</p>
			{:else}
				<div class="space-y-2">
					{#each wallet.data?.withdrawals ?? [] as w (w._id)}
						<div class="glass rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
							<div>
								<div class="font-medium text-sm">{fmt(w.amountKobo)} · {w.bankName}</div>
								<div class="text-xs text-[var(--color-muted)]">{w.accountName} · {w.accountNumber} · {new Date(w.createdAt).toLocaleString()}</div>
							</div>
							<span class="text-xs px-2.5 py-1 rounded-full border {statusClass(w.status)}">{statusLabel(w.status)}</span>
						</div>
					{/each}
				</div>
			{/if}
		</section>

		<section>
			<h2 class="font-display font-semibold mb-3">Ledger</h2>
			{#if (wallet.data?.ledger ?? []).length === 0}
				<p class="text-sm text-[var(--color-muted)]">No transactions yet.</p>
			{:else}
				<div class="glass rounded-2xl overflow-hidden">
					<div class="overflow-x-auto">
						<table class="w-full text-sm min-w-[540px]">
							<thead class="text-[var(--color-muted)] text-xs">
								<tr>
									<th class="text-left p-3">Date</th>
									<th class="text-left p-3">Description</th>
									<th class="text-left p-3">Type</th>
									<th class="text-right p-3">Amount</th>
								</tr>
							</thead>
							<tbody>
								{#each wallet.data?.ledger ?? [] as entry (entry._id)}
									<tr class="border-t border-[var(--color-line)]">
										<td class="p-3 text-xs text-[var(--color-muted)] whitespace-nowrap">{new Date(entry.createdAt).toLocaleDateString()}</td>
										<td class="p-3">{entry.description}</td>
										<td class="p-3 text-xs capitalize">{entry.category}</td>
										<td class="p-3 text-right whitespace-nowrap {entry.kind === 'credit' ? 'text-[#36D65C]' : 'text-red-300'}">{entry.kind === 'credit' ? '+' : '−'}{fmt(entry.amountKobo)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
			{/if}
		</section>
	{/if}
</div>
