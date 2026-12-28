<script lang="ts">
	import { useQuery, useMutation, useAction } from 'convex-svelte';
	import { anyApi } from 'convex/server';
	import { naira, roleLabel, statusLabel, statusClass, errorMessage } from '#lib/marketplace';

	const api = anyApi;
	let { data } = $props();
	const token = $derived(data.token ?? '');

	const market = useQuery(api.marketplace.adminData, () => (token ? { token } : 'skip'));
	const users = useQuery(api.users.list, () => (token ? { token } : 'skip'));
	const orgs = useQuery(api.organizations.list, {});
	const brands = useQuery(api.brands.list, {});
	const audit = useQuery(api.audit.list, () => (token ? { token } : 'skip'));
	const contents = useQuery(api.content.listAll, () => (token ? { token } : 'skip'));
	const removeContent = useMutation(api.content.remove);

	const setRole = useMutation(api.users.setRole);
	const setStatus = useMutation(api.users.setStatus);
	const createStaffAction = useAction(api.auth.createStaff);

	let newStaff = $state({ name: '', email: '', password: '', org: 'E-WIN HQ' });
	const createOrg = useMutation(api.organizations.create);
	const createBrand = useMutation(api.brands.create);

	const tabs = ['Overview', 'Users & roles', 'Organizations', 'Brands', 'Content library', 'Setup & deployment', 'Audit log'] as const;
	let tab = $state<(typeof tabs)[number]>('Overview');
	let error = $state('');
	let notice = $state('');
	let busy = $state(false);

	let newOrg = $state({ name: '', plan: 'Team', seats: 10 });
	let newBrand = $state('');

	const stats = $derived(market.data?.stats);
	const userList = $derived(users.data ?? []);
	const orgList = $derived(orgs.data ?? []);
	const brandList = $derived(brands.data ?? []);
	const auditList = $derived(audit.data ?? []);
	const contentList = $derived(contents.data ?? []);

	async function deleteContent(id: string, title: string) {
		if (!confirm(`Delete "${title}" from the content library?`)) return;
		await run(() => removeContent({ token, id }), `Content "${title}" deleted.`);
	}

	async function run(fn: () => Promise<unknown>, okMessage: string) {
		error = '';
		notice = '';
		busy = true;
		try {
			await fn();
			notice = okMessage;
		} catch (err) {
			error = errorMessage(err, 'Action failed.');
		} finally {
			busy = false;
		}
	}

	async function changeRole(id: string, role: string) {
		await run(() => setRole({ token, id, role }), 'User role updated.');
	}

	async function toggleStatus(user: { _id: string; status?: string }) {
		const next = user.status === 'active' || !user.status ? 'disabled' : 'active';
		await run(() => setStatus({ token, id: user._id, status: next }), `User marked ${next}.`);
	}

	async function submitOrg(e: SubmitEvent) {
		e.preventDefault();
		if (!newOrg.name.trim()) return;
		await run(
			() => createOrg({ token, name: newOrg.name, plan: newOrg.plan, seats: Number(newOrg.seats) || 1 }),
			`Organization "${newOrg.name}" created.`
		);
		newOrg = { name: '', plan: 'Team', seats: 10 };
	}

		async function submitBrand(e: SubmitEvent) {
		e.preventDefault();
		if (!newBrand.trim()) return;
		await run(
			() => createBrand({ token, name: newBrand, orgName: data.admin?.org }),
			`Brand "${newBrand}" added.`
		);
		newBrand = '';
	}

	async function submitStaff(e: SubmitEvent) {
		e.preventDefault();
		if (!newStaff.name.trim() || !newStaff.email.trim() || newStaff.password.length < 8) return;
		await run(
			() =>
				createStaffAction({
					token,
					name: newStaff.name,
					email: newStaff.email,
					password: newStaff.password,
					org: newStaff.org || 'E-WIN HQ'
				}),
			`Staff account created for ${newStaff.email}.`
		);
		newStaff = { name: '', email: '', password: '', org: 'E-WIN HQ' };
	}
</script>

<svelte:head><title>Administration · E-WIN Viral Studio</title></svelte:head>

{#if error}<div role="alert" class="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{error}</div>{/if}
{#if notice}<div role="status" class="mb-4 px-4 py-3 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>{/if}

<div class="flex flex-wrap gap-2 mb-6">
	{#each tabs as t}
		<button
			type="button"
			onclick={() => (tab = t)}
			class="px-4 py-2 rounded-lg text-sm border transition {tab === t ? 'border-[#36D65C]/60 bg-[#0B8F45]/20 text-[#36D65C]' : 'border-[var(--color-line)] bg-white/5 text-[var(--color-muted)] hover:text-[#EAF5EE]'}"
		>{t}</button>
	{/each}
</div>

{#if tab === 'Overview'}
	<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Users</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{userList.length}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Organizations</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{orgList.length}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Brands</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{brandList.length}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Released order value</div><div class="font-display text-2xl font-bold mt-2 text-gradient">{naira(stats?.grossKobo ?? 0)}</div></div>
	</div>
	<div class="grid lg:grid-cols-2 gap-6">
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Marketplace health</h2>
			<div class="space-y-2 text-sm">
				<div class="flex flex-wrap justify-between gap-2"><span class="text-[var(--color-muted)]">Orders</span><span>{stats?.orders ?? 0}</span></div>
				<div class="flex flex-wrap justify-between gap-2"><span class="text-[var(--color-muted)]">Released orders</span><span>{stats?.releasedOrders ?? 0}</span></div>
				<div class="flex flex-wrap justify-between gap-2"><span class="text-[var(--color-muted)]">Platform commission earned</span><span>{naira(stats?.commissionKobo ?? 0)}</span></div>
				<div class="flex flex-wrap justify-between gap-2"><span class="text-[var(--color-muted)]">Active seller subscriptions</span><span>{stats?.activeSubscriptions ?? 0}</span></div>
				<div class="flex flex-wrap justify-between gap-2"><span class="text-[var(--color-muted)]">Pending withdrawals</span><span>{naira(stats?.pendingWithdrawalsKobo ?? 0)}</span></div>
			</div>
			<a href="/admin/marketplace" class="inline-flex mt-4 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Open marketplace console</a>
		</div>
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Recent activity</h2>
			{#if auditList.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No activity yet.</p>
			{:else}
				<ul class="space-y-2 text-xs">
					{#each auditList.slice(0, 8) as event (event._id)}
						<li class="px-3 py-2 rounded-lg bg-white/5">
							<div class="flex flex-wrap justify-between gap-2"><span class="font-medium break-words">{event.action}</span><span class="text-[var(--color-muted)]">{new Date(event.ts).toLocaleString()}</span></div>
							<div class="text-[var(--color-muted)] break-words mt-0.5">{event.detail}</div>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
{:else if tab === 'Users & roles'}
	<div class="glass rounded-2xl p-5 mb-4">
		<h2 class="font-display font-semibold mb-3">Create E-WIN staff account</h2>
		<p class="text-xs text-[var(--color-muted)] mb-3">Staff get access to the internal E-WIN workspace. Their account is active immediately because you approve it by creating it.</p>
		<form class="grid sm:grid-cols-2 gap-3" onsubmit={submitStaff}>
			<div><label for="staff-name" class="text-xs text-[var(--color-muted)] mb-1 block">Full name</label><input id="staff-name" bind:value={newStaff.name} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div><label for="staff-email" class="text-xs text-[var(--color-muted)] mb-1 block">Email</label><input id="staff-email" type="email" bind:value={newStaff.email} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div><label for="staff-password" class="text-xs text-[var(--color-muted)] mb-1 block">Password (8+ chars)</label><input id="staff-password" type="password" bind:value={newStaff.password} required minlength="8" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div><label for="staff-org" class="text-xs text-[var(--color-muted)] mb-1 block">Organization</label><input id="staff-org" bind:value={newStaff.org} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div class="sm:col-span-2"><button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Create staff account</button></div>
		</form>
	</div>
	<div class="glass rounded-2xl overflow-hidden">
		<div class="overflow-x-auto">
			<table class="w-full text-sm min-w-[620px]">
				<thead class="text-[var(--color-muted)] text-xs">
					<tr><th class="text-left p-3">Name</th><th class="text-left p-3">Email</th><th class="text-left p-3">Role</th><th class="text-left p-3">Status</th><th class="text-right p-3">Action</th></tr>
				</thead>
				<tbody>
					{#each userList as u (u._id)}
						<tr class="border-t border-[var(--color-line)]">
							<td class="p-3">{u.name}<div class="text-xs text-[var(--color-muted)]">{u.org}</div></td>
							<td class="p-3 text-xs break-all">{u.email}</td>
							<td class="p-3">
								<label class="sr-only" for={'role-' + u._id}>Role for {u.email}</label>
								<select
									id={'role-' + u._id}
									value={u.role}
									disabled={busy || u.email === data.admin?.email}
									onchange={(e) => changeRole(u._id, (e.currentTarget as HTMLSelectElement).value)}
									class="px-2 py-1.5 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs"
								>
									<option value="client">Client</option>
									<option value="creator">Creator / business</option>
									<option value="staff">E-WIN staff</option>
								</select>
							</td>
							<td class="p-3"><span class="text-xs px-2 py-0.5 rounded-full border {statusClass(u.status === 'active' || !u.status ? 'active' : u.status)}">{statusLabel(u.status ?? 'active')}</span></td>
							<td class="p-3 text-right">
								<button type="button" disabled={busy || u.email === data.admin?.email} onclick={() => toggleStatus(u)} class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/5 disabled:opacity-40">
									{u.status === 'active' || !u.status ? 'Disable' : 'Enable'}
								</button>
							</td>
						</tr>
					{:else}
						<tr><td colspan="5" class="p-4 text-sm text-[var(--color-muted)]">No users yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{:else if tab === 'Organizations'}
	<div class="grid lg:grid-cols-2 gap-6">
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Organizations</h2>
			<ul class="space-y-2 text-sm">
				{#each orgList as o (o._id)}
					<li class="px-3 py-2 rounded-lg bg-white/5">{o.name} · {o.plan} · {o.seats} seats</li>
				{:else}
					<li class="text-sm text-[var(--color-muted)]">No organizations yet.</li>
				{/each}
			</ul>
		</div>
		<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitOrg}>
			<h2 class="font-display font-semibold">Add organization</h2>
			<div><label for="org-name" class="text-xs text-[var(--color-muted)] mb-1 block">Name</label><input id="org-name" bind:value={newOrg.name} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div class="grid sm:grid-cols-2 gap-3">
				<div><label for="org-plan" class="text-xs text-[var(--color-muted)] mb-1 block">Plan</label><input id="org-plan" bind:value={newOrg.plan} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
				<div><label for="org-seats" class="text-xs text-[var(--color-muted)] mb-1 block">Seats</label><input id="org-seats" type="number" min="1" bind:value={newOrg.seats} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			</div>
			<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Create organization</button>
		</form>
	</div>
{:else if tab === 'Brands'}
	<div class="grid lg:grid-cols-2 gap-6">
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Brands and businesses</h2>
			<ul class="space-y-2 text-sm max-h-96 overflow-y-auto scrollbar-thin">
				{#each brandList as b (b._id)}
					<li class="px-3 py-2 rounded-lg bg-white/5">
						<div class="flex flex-wrap justify-between gap-2">
							<span class="break-words">{b.name}</span>
							<span class="text-xs px-2 py-0.5 rounded-full border {statusClass(b.status ?? 'draft')}">{statusLabel(b.status ?? 'draft')}</span>
						</div>
						<div class="text-xs text-[var(--color-muted)] break-all">{b.ownerEmail ?? 'No owner'}</div>
					</li>
				{:else}
					<li class="text-sm text-[var(--color-muted)]">No brands yet.</li>
				{/each}
			</ul>
		</div>
		<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitBrand}>
			<h2 class="font-display font-semibold">Add a brand</h2>
			<div><label for="admin-brand" class="text-xs text-[var(--color-muted)] mb-1 block">Brand name</label><input id="admin-brand" bind:value={newBrand} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<button type="submit" disabled={busy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">Add brand</button>
			<p class="text-xs text-[var(--color-muted)]">To publish a brand with uploads and offers on the marketplace, use the Marketplace console.</p>
		</form>
	</div>
{:else if tab === 'Content library'}
	<div class="glass rounded-2xl overflow-hidden">
		<div class="p-4 border-b border-[var(--color-line)] flex flex-wrap items-center justify-between gap-2">
			<div>
				<h2 class="font-display font-semibold">All generated content</h2>
				<p class="text-xs text-[var(--color-muted)] mt-1">Content generated by users and admins in studio runs and marketplace orders. Delete removes it for the owner.</p>
			</div>
			<span class="text-xs text-[var(--color-muted)]">{contentList.length} item(s)</span>
		</div>
		<div class="overflow-x-auto max-h-[32rem] overflow-y-auto scrollbar-thin">
			<table class="w-full text-sm min-w-[760px]">
				<thead class="text-[var(--color-muted)] text-xs">
					<tr><th class="text-left p-3">Title</th><th class="text-left p-3">Owner</th><th class="text-left p-3">Kind</th><th class="text-left p-3">Source</th><th class="text-left p-3">Created</th><th class="text-right p-3">Action</th></tr>
				</thead>
				<tbody>
					{#each contentList as item (item._id)}
						<tr class="border-t border-[var(--color-line)] align-top">
							<td class="p-3 break-words">{item.title}<div class="text-xs text-[var(--color-muted)]">{item.campaignName ?? ''}</div></td>
							<td class="p-3 text-xs text-[var(--color-muted)] break-all">{item.ownerEmail}</td>
							<td class="p-3 text-xs">{item.kind}</td>
							<td class="p-3 text-xs">{item.source}</td>
							<td class="p-3 text-xs text-[var(--color-muted)] whitespace-nowrap">{new Date(item.createdAt).toLocaleString()}</td>
							<td class="p-3 text-right"><button type="button" disabled={busy} onclick={() => deleteContent(item._id, item.title)} class="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/40 text-red-200 text-xs hover:bg-red-500/25 disabled:opacity-60">Delete</button></td>
						</tr>
					{:else}
						<tr><td colspan="6" class="p-4 text-sm text-[var(--color-muted)]">No generated content yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{:else if tab === 'Setup & deployment'}
	<div class="space-y-6">
		<section class="glass-strong rounded-2xl p-5">
			<h2 class="font-display text-xl font-bold">Setup before you start</h2>
			<p class="text-sm text-[var(--color-muted)] mt-2">Super-admin only. Complete this once for a deployment. These details are kept out of the public creator guide.</p>
			<div class="mt-4 grid md:grid-cols-2 gap-4 text-sm">
				<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<h3 class="font-display font-semibold">1. Local development</h3>
					<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
						<li>Install Node.js 22 or newer.</li>
						<li>Run <code class="text-[#36D65C]">npm ci</code> in the project folder.</li>
						<li>Copy <code>.dev.vars.example</code> / <code>.env.example</code> and set the required secrets for local use.</li>
						<li>Run <code class="text-[#36D65C]">npm run dev -- --host 0.0.0.0 --port 3000</code>.</li>
						<li>Open <code>/studio</code> for the workflow and <code>/admin</code> for this console.</li>
					</ol>
				</div>
				<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<h3 class="font-display font-semibold">2. Accounts and access</h3>
					<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
						<li>Create the super admin account with <code>auth.seedSuperAdmin</code> in Convex. Never run it again over an existing production admin password.</li>
						<li>Approve E-WIN staff accounts from <strong>Users &amp; roles</strong>. Staff get the internal workspace only.</li>
						<li>Creators and clients sign up from <code>/signup</code>. Creators select their country; billing currency follows it (NGN for Nigeria, USD elsewhere).</li>
						<li>Hub identity link: when a browser has an E-WIN Hub session, the server verifies it at <code>https://ewinproject.org/api/auth/get-session</code> and links the hub user ID automatically. Admins can also set it in user profiles/settings.</li>
					</ol>
				</div>
			</div>
		</section>

		<section class="glass-strong rounded-2xl p-5">
			<h2 class="font-display text-xl font-bold">Deploy &amp; secrets</h2>
			<div class="mt-4 grid md:grid-cols-2 gap-4 text-sm">
				<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<h3 class="font-display font-semibold">Cloudflare Worker</h3>
					<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
						<li>Build command: <code class="text-[#36D65C]">npm run build</code>.</li>
						<li>Deploy command: <code class="text-[#36D65C]">npx wrangler deploy</code>.</li>
						<li>In Cloudflare open the Worker → <strong>Settings → Variables and Secrets</strong>.</li>
						<li>Add runtime secrets there. Never commit secrets to the repository or any page.</li>
					</ol>
				</div>
				<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
					<h3 class="font-display font-semibold">Runtime secrets and variables</h3>
					<ul class="mt-2 space-y-1.5 text-[var(--color-muted)]">
						<li><code class="text-[#36D65C]">ADMIN_SESSION_SECRET</code> — signs the admin session cookie (32+ random characters).</li>
						<li><code class="text-[#36D65C]">VITE_CONVEX_URL</code> and <code class="text-[#36D65C]">VITE_CONVEX_SITE_URL</code> — public Convex endpoints for the app.</li>
						<li><code class="text-[#36D65C]">PAYSTACK_SECRET_KEY</code> — server-side Paystack payments (NGN and USD supported). Without it, payments run in test mode.</li>
						<li><code class="text-[#36D65C]">CONVEX_DEPLOY_KEY</code> — CI/CLI deployment only; deploy with <code>npx convex deploy --yes</code>.</li>
						<li><code class="text-[#36D65C]">APP_URL</code> — public origin used for payment callbacks.</li>
						<li>Optional <code class="text-[#36D65C]">GITHUB_TOKEN</code> — used only by repository automation.</li>
					</ul>
				</div>
			</div>
			<div class="mt-4 p-3 rounded-xl bg-[#07110C]/70 border border-[var(--color-line)] text-xs text-[var(--color-muted)]">
				Media uploads and rendered files live in the browser (IndexedDB). Run metadata, accounts, brands, orders, wallet ledger, withdrawals and generated content live in Convex. Currency rate: $1 = ₦1,600; subscription is ₦10,000 in Nigeria and $10 outside Nigeria.
			</div>
		</section>

		<section class="glass-strong rounded-2xl p-5">
			<h2 class="font-display text-xl font-bold">Administration console</h2>
			<p class="text-sm text-[var(--color-muted)] mt-2">This console is for super admins only. Links are hidden from creators and clients; direct access is blocked by the route guard.</p>
			<div class="mt-3 grid sm:grid-cols-2 gap-3 text-sm text-[var(--color-muted)]">
				<p><strong class="text-[#EAF5EE]">Users &amp; roles</strong> — approve staff, change roles and disable accounts. The super admin email is protected.</p>
				<p><strong class="text-[#EAF5EE]">Organizations</strong> — create and view organizations and seats.</p>
				<p><strong class="text-[#EAF5EE]">Brands</strong> — view every brand and add internal brands.</p>
				<p><strong class="text-[#EAF5EE]">Content library</strong> — all generated content from every user and admin; delete any item.</p>
				<p><strong class="text-[#EAF5EE]">Audit log</strong> — every sensitive action with time, actor and detail.</p>
				<p><strong class="text-[#EAF5EE]">Marketplace console</strong> — activate subscriptions, resolve orders, approve or reject withdrawals.</p>
			</div>
			<a href="/admin/marketplace" class="inline-flex mt-4 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Open marketplace console</a>
		</section>
	</div>
{:else if tab === 'Audit log'}
	<div class="glass rounded-2xl overflow-hidden">
		<div class="overflow-x-auto max-h-[30rem] overflow-y-auto scrollbar-thin">
			<table class="w-full text-sm min-w-[680px]">
				<thead class="text-[var(--color-muted)] text-xs">
					<tr><th class="text-left p-3">Time</th><th class="text-left p-3">Action</th><th class="text-left p-3">Detail</th><th class="text-left p-3">Actor</th></tr>
				</thead>
				<tbody>
					{#each auditList as event (event._id)}
						<tr class="border-t border-[var(--color-line)] align-top">
							<td class="p-3 text-xs text-[var(--color-muted)] whitespace-nowrap">{new Date(event.ts).toLocaleString()}</td>
							<td class="p-3 text-xs break-words">{event.action}</td>
							<td class="p-3 text-xs break-words">{event.detail}</td>
							<td class="p-3 text-xs break-all">{event.actorEmail ?? '—'}</td>
						</tr>
					{:else}
						<tr><td colspan="4" class="p-4 text-sm text-[var(--color-muted)]">No audit events yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{/if}
