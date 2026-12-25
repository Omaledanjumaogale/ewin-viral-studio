<script lang="ts">
	import {
		store,
		addAdminUser,
		setUserStatus,
		setUserRole,
		addOrganization,
		addBrand,
		updatePolicies,
		updateQuota,
		estimatedCost,
		resetDemoData,
		type AdminUser
	} from '#lib/state.svelte';
	import { kpiSummary } from '#lib/state.svelte';
	import { notify } from '#lib/notify.svelte';

	const tabs = ['Overview', 'Users & roles', 'Organizations', 'Brands', 'Quotas & policies', 'Audit log'] as const;
	let tab = $state<(typeof tabs)[number]>('Overview');
	const roles: AdminUser['role'][] = ['Super Admin', 'Admin', 'Editor', 'Reviewer', 'Viewer'];

	let newUser = $state({ name: '', email: '', role: 'Editor' as AdminUser['role'], org: 'E-WIN HQ' });
	let newOrg = $state({ name: '', plan: 'Team', seats: 10 });
	let newBrand = $state('');
	let notice = $state('');
	const kpis = $derived(kpiSummary());

	function flash(msg: string) {
		notice = msg;
		notify('success', msg);
		setTimeout(() => (notice = ''), 2500);
	}

	function submitUser(e: SubmitEvent) {
		e.preventDefault();
		if (!newUser.name.trim() || !newUser.email.trim()) return;
		addAdminUser(newUser);
		flash(`Invitation created for ${newUser.email}`);
		newUser = { name: '', email: '', role: 'Editor', org: store.organizations[0]?.name ?? 'E-WIN HQ' };
	}

	function submitOrg(e: SubmitEvent) {
		e.preventDefault();
		if (!newOrg.name.trim()) return;
		addOrganization(newOrg.name, newOrg.plan, Number(newOrg.seats) || 1);
		flash(`Organization ${newOrg.name} created`);
		newOrg = { name: '', plan: 'Team', seats: 10 };
	}

	function submitBrand(e: SubmitEvent) {
		e.preventDefault();
		if (!newBrand.trim()) return;
		addBrand(newBrand);
		flash(`Brand profile ${newBrand} added`);
		newBrand = '';
	}
</script>

{#if notice}
	<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{notice}</div>
{/if}

<div class="flex flex-wrap gap-2 mb-6">
	{#each tabs as t}
		<button
			onclick={() => (tab = t)}
			class="px-4 py-2 rounded-lg text-sm border transition {tab === t ? 'border-[#36D65C]/60 bg-[#0B8F45]/20 text-[#36D65C]' : 'border-[var(--color-line)] bg-white/5 text-[var(--color-muted)] hover:text-[#EAF5EE]'}"
		>{t}</button>
	{/each}
</div>

{#if tab === 'Overview'}
	<div class="grid md:grid-cols-4 gap-4 mb-6">
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Organizations</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{store.organizations.length}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Users</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{store.adminUsers.length}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Active campaigns</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{kpis.activeCampaigns}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Credits used</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{Math.round((store.quota.used / store.quota.limit) * 100)}%</div></div>
	</div>
	<div class="grid lg:grid-cols-2 gap-6">
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Platform health</h2>
			<div class="space-y-2 text-sm">
				<div class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Skills in registry</span><span>{store.skills.length}</span></div>
				<div class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Pipeline runs (session)</span><span>{store.pipelines.length}</span></div>
				<div class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Connected platforms</span><span>{store.platforms.filter((p) => p.connected).length} / {store.platforms.length}</span></div>
				<div class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Estimated model spend</span><span>${estimatedCost()}</span></div>
				<div class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Publishing posts</span><span>{store.posts.length}</span></div>
			</div>
		</div>
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Security posture</h2>
			<ul class="space-y-2 text-sm">
				<li class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Admin session protection</span><span class="text-[#36D65C]">HTTP-only signed cookie</span></li>
				<li class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Session signing key</span><span class="text-[#36D65C]">Cloudflare secret ADMIN_SESSION_SECRET</span></li>
				<li class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Password storage</span><span class="text-[#36D65C]">PBKDF2-SHA256 hash</span></li>
				<li class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Unknown rights media</span><span class="text-[#36D65C]">{store.policies.blockUnknownRights ? 'Blocked' : 'Allowed'}</span></li>
				<li class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">External publishing</span><span class="text-[var(--color-muted)]">{store.policies.externalPublishing ? 'Authorized' : 'Approval required'}</span></li>
				<li class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Data retention</span><span>{store.policies.retentionDays} days</span></li>
			</ul>
			<button onclick={() => resetDemoData()} class="mt-4 px-4 py-2 rounded-lg glass text-xs hover:bg-white/5">Reset sample data</button>
		</div>
	</div>

{:else if tab === 'Users & roles'}
	<div class="grid lg:grid-cols-3 gap-6">
		<div class="lg:col-span-2 glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Workspace users</h2>
			<div class="hidden md:block overflow-x-auto">
				<table class="w-full text-sm">
					<thead class="text-[var(--color-muted)] text-xs">
						<tr><th class="text-left py-2">User</th><th class="text-left py-2">Organization</th><th class="text-left py-2">Role</th><th class="text-left py-2">Status</th><th class="text-left py-2">Actions</th></tr>
					</thead>
					<tbody>
						{#each store.adminUsers as u (u.id)}
							<tr class="border-t border-[var(--color-line)]">
								<td class="py-2.5 pr-3"><div class="font-medium">{u.name}</div><div class="text-xs text-[var(--color-muted)]">{u.email}</div></td>
								<td class="py-2.5 pr-3 text-[var(--color-muted)]">{u.org}</td>
								<td class="py-2.5 pr-3">
									<label class="sr-only" for={'role-' + u.id}>Role for {u.name}</label>
									<select id={'role-' + u.id} value={u.role} onchange={(e) => setUserRole(u.id, (e.currentTarget as HTMLSelectElement).value as AdminUser['role'])} class="px-2 py-1.5 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs">
										{#each roles as r}<option value={r}>{r}</option>{/each}
									</select>
								</td>
								<td class="py-2.5 pr-3"><span class="text-xs px-2 py-0.5 rounded-full border border-[var(--color-line)] {u.status === 'active' ? 'text-[#36D65C]' : u.status === 'suspended' ? 'text-red-300' : 'text-yellow-300'}">{u.status}</span></td>
								<td class="py-2.5">
									{#if u.email.toLowerCase() !== 'omaledanjumaogale@gmail.com'}
										{#if u.status === 'suspended'}
											<button onclick={() => setUserStatus(u.id, 'active')} class="text-xs text-[#36D65C] hover:underline">Reactivate</button>
										{:else}
											<button onclick={() => setUserStatus(u.id, 'suspended')} class="text-xs text-red-300 hover:underline">Suspend</button>
										{/if}
									{:else}
										<span class="text-xs text-[var(--color-muted)]">Protected</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="md:hidden space-y-3">
				{#each store.adminUsers as u (u.id)}
					<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)] space-y-2">
						<div class="min-w-0">
							<div class="font-medium text-sm break-words">{u.name}</div>
							<div class="text-xs text-[var(--color-muted)] break-all">{u.email}</div>
						</div>
						<div class="flex flex-wrap items-center gap-2 text-xs">
							<span class="text-[var(--color-muted)]">{u.org}</span>
							<span class="px-2 py-0.5 rounded-full border border-[var(--color-line)] {u.status === 'active' ? 'text-[#36D65C]' : u.status === 'suspended' ? 'text-red-300' : 'text-yellow-300'}">{u.status}</span>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							<label class="sr-only" for={'m-role-' + u.id}>Role for {u.name}</label>
							<select id={'m-role-' + u.id} value={u.role} onchange={(e) => setUserRole(u.id, (e.currentTarget as HTMLSelectElement).value as AdminUser['role'])} class="flex-1 min-w-[140px] px-2 py-1.5 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs">
								{#each roles as r}<option value={r}>{r}</option>{/each}
							</select>
							{#if u.email.toLowerCase() !== 'omaledanjumaogale@gmail.com'}
								{#if u.status === 'suspended'}
									<button onclick={() => setUserStatus(u.id, 'active')} class="text-xs text-[#36D65C] hover:underline px-2 py-1.5">Reactivate</button>
								{:else}
									<button onclick={() => setUserStatus(u.id, 'suspended')} class="text-xs text-red-300 hover:underline px-2 py-1.5">Suspend</button>
								{/if}
							{:else}
								<span class="text-xs text-[var(--color-muted)]">Protected</span>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>
		<form class="glass rounded-2xl p-5 space-y-3" onsubmit={submitUser}>
			<h2 class="font-display font-semibold">Invite user</h2>
			<div><label for="nu-name" class="text-xs text-[var(--color-muted)] mb-1 block">Full name</label><input id="nu-name" bind:value={newUser.name} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div><label for="nu-email" class="text-xs text-[var(--color-muted)] mb-1 block">Email</label><input id="nu-email" type="email" bind:value={newUser.email} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div><label for="nu-role" class="text-xs text-[var(--color-muted)] mb-1 block">Role</label><select id="nu-role" bind:value={newUser.role} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">{#each roles as r}<option value={r}>{r}</option>{/each}</select></div>
			<div><label for="nu-org" class="text-xs text-[var(--color-muted)] mb-1 block">Organization</label><select id="nu-org" bind:value={newUser.org} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">{#each store.organizations as o}<option value={o.name}>{o.name}</option>{/each}</select></div>
			<button type="submit" class="w-full px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Send invitation</button>
		</form>
	</div>

{:else if tab === 'Organizations'}
	<div class="grid lg:grid-cols-3 gap-6">
		<div class="lg:col-span-2 space-y-3">
			{#each store.organizations as o (o.id)}
				<div class="glass rounded-2xl p-5 flex items-center justify-between gap-4">
					<div>
						<div class="font-display font-semibold">{o.name}</div>
						<div class="text-xs text-[var(--color-muted)] mt-1">{o.plan} · {o.seats} seats · {store.adminUsers.filter((u) => u.org === o.name).length} users</div>
					</div>
					<span class="text-xs px-2 py-0.5 rounded-full bg-[#0B8F45]/20 text-[#36D65C] border border-[#36D65C]/30">{o.plan}</span>
				</div>
			{/each}
		</div>
		<form class="glass rounded-2xl p-5 space-y-3 h-fit" onsubmit={submitOrg}>
			<h2 class="font-display font-semibold">New organization</h2>
			<div><label for="no-name" class="text-xs text-[var(--color-muted)] mb-1 block">Name</label><input id="no-name" bind:value={newOrg.name} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<div><label for="no-plan" class="text-xs text-[var(--color-muted)] mb-1 block">Plan</label><select id="no-plan" bind:value={newOrg.plan} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm"><option>Team</option><option>Business</option><option>Enterprise</option></select></div>
			<div><label for="no-seats" class="text-xs text-[var(--color-muted)] mb-1 block">Seats</label><input id="no-seats" type="number" min="1" bind:value={newOrg.seats} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<button type="submit" class="w-full px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Create organization</button>
		</form>
	</div>

{:else if tab === 'Brands'}
	<div class="grid lg:grid-cols-3 gap-6">
		<div class="lg:col-span-2 grid sm:grid-cols-2 gap-3">
			{#each store.brands as b}
				<div class="glass rounded-2xl p-5"><div class="font-display font-semibold">{b}</div><div class="text-xs text-[var(--color-muted)] mt-1">Available in the workflow as Production settings → Brand profile</div></div>
			{/each}
		</div>
		<form class="glass rounded-2xl p-5 space-y-3 h-fit" onsubmit={submitBrand}>
			<h2 class="font-display font-semibold">Add brand profile</h2>
			<div><label for="nb-name" class="text-xs text-[var(--color-muted)] mb-1 block">Brand name</label><input id="nb-name" bind:value={newBrand} required class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
			<button type="submit" class="w-full px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Add brand</button>
		</form>
	</div>

{:else if tab === 'Quotas & policies'}
	<div class="grid lg:grid-cols-2 gap-6">
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Usage & quota</h2>
			<div class="text-sm space-y-3">
				<div class="flex flex-wrap justify-between gap-x-3 gap-y-0.5"><span class="text-[var(--color-muted)]">Credits used</span><span>{store.quota.used.toLocaleString()} / {store.quota.limit.toLocaleString()}</span></div>
				<div class="h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#0B8F45] to-[#36D65C]" style="width:{Math.min(100, (store.quota.used / store.quota.limit) * 100)}%"></div></div>
				<div class="flex items-end gap-3 pt-2">
					<div class="flex-1"><label for="quota" class="text-xs text-[var(--color-muted)] mb-1 block">Monthly credit limit</label><input id="quota" type="number" min="100" step="100" value={store.quota.limit} onchange={(e) => updateQuota(Number((e.currentTarget as HTMLInputElement).value))} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></div>
					<div class="text-sm text-[var(--color-muted)] pb-2">Est. spend: ${estimatedCost()}</div>
				</div>
			</div>
		</div>
		<div class="glass rounded-2xl p-5">
			<h2 class="font-display font-semibold mb-3">Governance policies</h2>
			<ul class="space-y-3 text-sm">
				<li class="flex items-center justify-between gap-4"><span>Human approval before publishing</span><input type="checkbox" aria-label="Human approval before publishing" checked={store.policies.approvalRequired} onchange={(e) => updatePolicies({ approvalRequired: e.currentTarget.checked })} class="accent-[#36D65C] h-4 w-4" /></li>
				<li class="flex items-center justify-between gap-4"><span>Block unknown or restricted rights</span><input type="checkbox" aria-label="Block unknown or restricted rights" checked={store.policies.blockUnknownRights} onchange={(e) => updatePolicies({ blockUnknownRights: e.currentTarget.checked })} class="accent-[#36D65C] h-4 w-4" /></li>
				<li class="flex items-center justify-between gap-4"><span>Allow external publishing (Level 3)</span><input type="checkbox" aria-label="Allow external publishing" checked={store.policies.externalPublishing} onchange={(e) => updatePolicies({ externalPublishing: e.currentTarget.checked })} class="accent-[#36D65C] h-4 w-4" /></li>
				<li class="flex items-center justify-between gap-4"><span>Exclude customer media from model training</span><input type="checkbox" aria-label="Exclude customer media from model training" checked={store.policies.trainingOptOut} onchange={(e) => updatePolicies({ trainingOptOut: e.currentTarget.checked })} class="accent-[#36D65C] h-4 w-4" /></li>
				<li class="flex items-center justify-between gap-4"><span>Data retention (days)</span><input type="number" aria-label="Data retention days" min="7" max="365" value={store.policies.retentionDays} onchange={(e) => updatePolicies({ retentionDays: Number(e.currentTarget.value) })} class="w-24 px-3 py-1.5 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" /></li>
			</ul>
		</div>
	</div>

{:else}
	<div class="glass rounded-2xl p-5">
		<div class="flex items-center justify-between mb-3">
			<h2 class="font-display font-semibold">Audit log</h2>
			<span class="text-xs text-[var(--color-muted)]">{store.audit.length} events</span>
		</div>
		<ul class="space-y-1 text-xs text-[var(--color-muted)] max-h-[520px] overflow-y-auto scrollbar-thin">
			{#each store.audit as e (e.id)}
				<li class="flex flex-wrap gap-2 px-3 py-2 rounded-lg bg-white/5"><span class="font-mono">{e.ts}</span><span class="text-[#36D65C] font-mono">{e.action}</span><span>{e.detail}</span></li>
			{/each}
		</ul>
	</div>
{/if}
