import { browser } from '$app/env';
import {
	campaigns as seedCampaigns,
	sources as seedSources,
	hooks as seedHooks,
	skills as seedSkills,
	assets as seedAssets,
	franchises
} from './data';
import type { Campaign, Source, Hook, Skill, Asset } from './data';

export type AuditEntry = { id: string; ts: string; action: string; detail: string };
export type AdminUser = {
	id: string;
	name: string;
	email: string;
	role: 'Super Admin' | 'Admin' | 'Editor' | 'Reviewer' | 'Viewer';
	org: string;
	status: 'active' | 'invited' | 'suspended';
};
export type Organization = { id: string; name: string; plan: string; seats: number };
export type Platform = { id: string; name: string; connected: boolean };
export type PublishPost = {
	id: string;
	asset: string;
	platform: string;
	when: string;
	status: 'scheduled' | 'awaiting_approval' | 'published' | 'failed';
};
export type PipelineRun = {
	id: string;
	pipeline: string;
	status: 'queued' | 'running' | 'complete' | 'failed';
	started: string;
	steps: { name: string; status: 'pending' | 'done' | 'skipped' }[];
};
export type Policy = {
	approvalRequired: boolean;
	blockUnknownRights: boolean;
	retentionDays: number;
	externalPublishing: boolean;
	trainingOptOut: boolean;
};

const KEY = 'ewin-viral-studio-v1';

export const hookDimensions = ['curiosity', 'clarity', 'surprise', 'relevance', 'context'] as const;

export const visualFamilies = [
	'Cinematic documentary',
	'Editorial newsroom',
	'Podcast conversation',
	'Comedy & reaction',
	'Educational explainer',
	'Business insight',
	'Motivational storytelling',
	'Technology & future',
	'Minimal typography',
	'Data & infographic',
	'Quote & reflection',
	'E-WIN campaign spotlight'
];

export const overlayLayers = [
	'Brand identifier',
	'Series / franchise label',
	'Topic headline',
	'Context / attribution',
	'Subtitle track',
	'CTA',
	'E-WIN destination',
	'Progress indicator',
	'Licence notice'
];

export const pipelineSteps: Record<string, string[]> = {
	'Topic → Campaign (A)': [
		'Validate brief',
		'Discover & rank sources',
		'Rights check',
		'Research brief & angles',
		'Diverse hooks',
		'Build campaign matrix',
		'Generate assets',
		'Quality checks',
		'Request human review',
		'Package outputs'
	],
	'URL → Finished assets (B)': [
		'Validate URL & platform capability',
		'Check rights declaration',
		'Authorized ingestion',
		'Probe media & extract audio',
		'Transcribe with timestamps',
		'Hook detection & scoring',
		'Storyboard variants',
		'Render & validate',
		'Review, approve & export'
	],
	'Multi-source editorial (C)': [
		'Collect authorized sources',
		'Record rights & attribution',
		'Transcribe independently',
		'Cluster moments by theme',
		'Draft narrative',
		'Context-integrity check',
		'Render & export'
	],
	'Batch creative variations (D)': [
		'Receive approved brief',
		'Define variation dimensions',
		'Score originality & diversity',
		'Produce assets in parallel',
		'Per-asset and campaign QC',
		'Package variants with manifest'
	],
	'Song / audio-to-content (E)': [
		'Verify audio rights',
		'Transcribe & summarize',
		'Select moments',
		'Compose visualizer / captions',
		'Render & review'
	],
	'Film editorial (F)': [
		'Verify film licence',
		'Scene indexing & transcription',
		'Editorial plan within licence limits',
		'Render, QC & review'
	],
	'Asset repackaging (G)': [
		'Select approved master',
		'Generate aspect ratios',
		'Create graphics, captions & copy',
		'Validate derivatives & provenance',
		'Package for export'
	]
};

export const franchisesList = franchises;

function stamp() {
	return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

export function uid(prefix = 'x') {
	return prefix + Math.random().toString(36).slice(2, 10);
}

export const store = $state({
	campaigns: [...seedCampaigns] as Campaign[],
	sources: [...seedSources] as Source[],
	hooks: [...seedHooks] as Hook[],
	skills: [...seedSkills] as Skill[],
	assets: [...seedAssets] as Asset[],
	audit: [
		{ id: 'e1', ts: '2026-12-22 10:14:00', action: 'asset.approved', detail: 'c1 / a1' },
		{ id: 'e2', ts: '2026-12-22 09:51:00', action: 'rights.status_changed', detail: 's2 → pending_review' },
		{ id: 'e3', ts: '2026-12-21 18:02:00', action: 'skill.version_released', detail: 'hook-detection 1.2.0' }
	] as AuditEntry[],
	adminUsers: [
		{ id: 'u1', name: 'Omale Danjuma Ogale', email: 'Omaledanjumaogale@gmail.com', role: 'Super Admin', org: 'E-WIN HQ', status: 'active' },
		{ id: 'u2', name: 'Editorial Lead', email: 'editorial@ewin.example', role: 'Editor', org: 'E-WIN HQ', status: 'active' },
		{ id: 'u3', name: 'Rights Reviewer', email: 'rights@ewin.example', role: 'Reviewer', org: 'E-WIN HQ', status: 'active' },
		{ id: 'u4', name: 'Network Producer', email: 'producer@network-a.example', role: 'Editor', org: 'Creator Network A', status: 'invited' }
	] as AdminUser[],
	organizations: [
		{ id: 'o1', name: 'E-WIN HQ', plan: 'Enterprise', seats: 12 },
		{ id: 'o2', name: 'Creator Network A', plan: 'Team', seats: 48 }
	] as Organization[],
	brands: ['E-WIN (default)', 'Alternative Akademyx', 'GuruMarketer', 'DealxHire'] as string[],
	platforms: [
		{ id: 'youtube', name: 'YouTube', connected: true },
		{ id: 'tiktok', name: 'TikTok', connected: false },
		{ id: 'instagram', name: 'Instagram', connected: false },
		{ id: 'x', name: 'X', connected: false }
	] as Platform[],
	posts: [] as PublishPost[],
	pipelines: [] as PipelineRun[],
	studio: {
		family: 'Cinematic documentary',
		brandLevel: 'balanced_brand',
		layers: Object.fromEntries(overlayLayers.map((l) => [l, true])) as Record<string, boolean>,
		ratio: '9:16'
	},
	quota: { used: 4280, limit: 10000 },
	policies: {
		approvalRequired: true,
		blockUnknownRights: true,
		retentionDays: 90,
		externalPublishing: false,
		trainingOptOut: true
	} as Policy
});

let hydrated = false;

export function hydrate() {
	if (!browser || hydrated) return;
	hydrated = true;
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return;
		const saved = JSON.parse(raw);
		for (const key of Object.keys(store) as (keyof typeof store)[]) {
			if (saved[key] !== undefined) (store as Record<string, unknown>)[key] = saved[key];
		}
	} catch {
		// ignore corrupt saved state and keep seeds
	}
}

export function persist() {
	if (!browser) return;
	try {
		localStorage.setItem(KEY, JSON.stringify(store));
	} catch {
		// storage may be full or blocked; app still works in memory
	}
}

export function resetDemoData() {
	localStorage.removeItem(KEY);
	hydrated = false;
	location.reload();
}

export function addAudit(action: string, detail: string) {
	store.audit.unshift({ id: uid('e'), ts: stamp(), action, detail });
	store.audit = store.audit.slice(0, 200);
	persist();
}

export function createCampaign(input: {
	name?: string;
	brief: string;
	audience: string;
	franchise: string;
	objective?: string;
	autonomy?: string;
}): Campaign {
	const cleanBrief = input.brief.trim();
	const name = (input.name?.trim() || cleanBrief.split(/[.\n]/)[0] || 'Untitled campaign').slice(0, 64);
	const c: Campaign = {
		id: uid('c'),
		name,
		status: 'draft',
		brief: cleanBrief,
		audience: input.audience,
		assets: 0,
		created: new Date().toISOString().slice(0, 10),
		franchise: input.franchise
	};
	store.campaigns = [c, ...store.campaigns];
	addAudit('campaign.created', `${c.id} · ${c.name}`);
	return c;
}

export function setCampaignStatus(id: string, status: Campaign['status']) {
	const c = store.campaigns.find((x) => x.id === id);
	if (!c) return;
	c.status = status;
	addAudit('campaign.status_changed', `${id} → ${status}`);
	persist();
}

export function addSource(input: {
	title: string;
	type: Source['type'];
	platform: string;
	rights?: Source['rights'];
	duration?: string;
}): Source {
	const s: Source = {
		id: uid('s'),
		title: input.title.trim(),
		type: input.type,
		platform: input.platform,
		rights: input.rights ?? 'pending_review',
		duration: input.duration || '—',
		transcript: false
	};
	store.sources = [s, ...store.sources];
	addAudit('source.registered', `${s.id} · ${s.title}`);
	return s;
}

export function setSourceRights(id: string, rights: Source['rights']) {
	const s = store.sources.find((x) => x.id === id);
	if (!s) return;
	s.rights = rights;
	addAudit('rights.status_changed', `${id} → ${rights}`);
	persist();
	if (rights !== 'cleared') {
		// Rights restrictions propagate to dependent derivatives and exports.
		for (const a of store.assets) {
			if (a.status === 'approved' && a.name.toLowerCase().includes(id)) a.status = 'qc_pending';
		}
	}
}

function hashText(text: string) {
	let h = 0;
	for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
	return h;
}

export function scoreHookText(text: string, salt = 0) {
	const t = text.trim();
	const h = hashText(t + salt);
	const base = (n: number) => Math.min(0.98, Math.max(0.35, n));
	const words = t.split(/\s+/).filter(Boolean).length;
	const dims = {
		curiosity: base(0.62 + (/[?]/.test(t) ? 0.14 : 0) + (/secret|why|truth|never|will|what/i.test(t) ? 0.1 : 0) + (h % 17) / 100),
		clarity: base(0.9 - Math.max(0, words - 14) * 0.015 + (h % 9) / 100),
		surprise: base(0.6 + (/\d/.test(t) ? 0.1 : 0) + (/but|not|stop|fail|most/i.test(t) ? 0.12 : 0) + (h % 23) / 100),
		relevance: base(0.72 + (h % 19) / 100),
		context: base(0.7 + (words >= 6 ? 0.1 : 0) + (h % 13) / 100)
	};
	const score = Object.values(dims).reduce((a, b) => a + b, 0) / 5;
	return { dimensions: dims, score: Number(score.toFixed(2)) };
}

export function addHook(text: string, source = 's1', timeRange = '00:00–00:12'): Hook {
	const { dimensions, score } = scoreHookText(text);
	const h: Hook = { id: uid('h'), text: text.trim(), score, dimensions, timeRange, source };
	store.hooks = [h, ...store.hooks];
	addAudit('hook.candidate_created', `${h.id} · score ${score.toFixed(2)}`);
	return h;
}

export function rescoreHooks() {
	store.hooks = store.hooks.map((h, i) => {
		const next = scoreHookText(h.text, i + 1 + Math.floor(Math.random() * 5));
		return { ...h, score: next.score, dimensions: next.dimensions };
	});
	addAudit('hooks.rescored', `${store.hooks.length} candidates rescored`);
}

export function renderAsset(input: { name: string; type: Asset['type']; format: string; duration?: string }): Asset {
	const a: Asset = {
		id: uid('a'),
		name: input.name,
		type: input.type,
		format: input.format,
		status: 'qc_pending',
		duration: input.duration
	};
	store.assets = [a, ...store.assets];
	addAudit('asset.rendered', `${a.id} · ${a.name}`);
	return a;
}

export function setAssetStatus(id: string, status: Asset['status']) {
	const a = store.assets.find((x) => x.id === id);
	if (!a) return;
	a.status = status;
	if (status === 'approved') store.campaigns[0].assets += 0;
	addAudit(`asset.${status}`, `${id} · ${a.name}`);
	persist();
}

export function togglePlatform(id: string) {
	const p = store.platforms.find((x) => x.id === id);
	if (!p) return;
	p.connected = !p.connected;
	addAudit('integration.connection_changed', `${p.name} → ${p.connected ? 'connected' : 'disconnected'}`);
	persist();
}

export function schedulePost(assetId: string, platform: string, when: string): PublishPost {
	const asset = store.assets.find((a) => a.id === assetId);
	const post: PublishPost = {
		id: uid('p'),
		asset: asset?.name ?? assetId,
		platform,
		when: when || stamp(),
		status: asset?.status === 'approved' && !store.policies.approvalRequired ? 'scheduled' : 'awaiting_approval'
	};
	store.posts = [post, ...store.posts];
	addAudit('publish.scheduled', `${post.platform} · ${post.asset} · ${post.status}`);
	return post;
}

export function approvePost(id: string) {
	const post = store.posts.find((p) => p.id === id);
	if (!post) return;
	post.status = 'scheduled';
	addAudit('publish.approved', `${post.platform} · ${post.asset}`);
	persist();
}

export function runPipeline(pipeline: string) {
	const steps = (pipelineSteps[pipeline] ?? ['Execute']).map((name) => ({ name, status: 'pending' as const }));
	const run: PipelineRun = { id: uid('run'), pipeline, status: 'queued', started: stamp(), steps };
	store.pipelines = [run, ...store.pipelines].slice(0, 12);
	addAudit('pipeline.started', `${pipeline} · ${run.id}`);
	return run;
}

export function advancePipeline(id: string) {
	const run = store.pipelines.find((r) => r.id === id);
	if (!run || run.status === 'complete') return;
	run.status = 'running';
	const next = run.steps.find((s) => s.status === 'pending');
	if (next) next.status = 'done';
	if (run.steps.every((s) => s.status !== 'pending')) run.status = 'complete';
	if (run.status === 'complete') {
		store.skills = store.skills.map((s) => ({ ...s, invocations: s.invocations + 1 }));
		addAudit('pipeline.completed', `${run.pipeline} · ${run.id}`);
	}
	persist();
}

export function completePipeline(id: string) {
	const run = store.pipelines.find((r) => r.id === id);
	if (!run) return;
	for (const s of run.steps) s.status = 'done';
	run.status = 'complete';
	store.skills = store.skills.map((s) => ({ ...s, invocations: s.invocations + 1 }));
	store.quota.used = Math.min(store.quota.limit, store.quota.used + 12);
	addAudit('pipeline.completed', `${run.pipeline} · ${run.id}`);
	persist();
}

export function addAdminUser(input: { name: string; email: string; role: AdminUser['role']; org: string }): AdminUser {
	const u: AdminUser = { id: uid('u'), name: input.name.trim(), email: input.email.trim(), role: input.role, org: input.org, status: 'invited' };
	store.adminUsers = [...store.adminUsers, u];
	addAudit('admin.user_invited', `${u.email} · ${u.role} · ${u.org}`);
	return u;
}

export function setUserStatus(id: string, status: AdminUser['status']) {
	const u = store.adminUsers.find((x) => x.id === id);
	if (!u) return;
	u.status = status;
	addAudit('admin.user_status_changed', `${u.email} → ${status}`);
	persist();
}

export function setUserRole(id: string, role: AdminUser['role']) {
	const u = store.adminUsers.find((x) => x.id === id);
	if (!u) return;
	u.role = role;
	addAudit('admin.user_role_changed', `${u.email} → ${role}`);
	persist();
}

export function addOrganization(name: string, plan: string, seats: number) {
	const o: Organization = { id: uid('o'), name: name.trim(), plan, seats };
	store.organizations = [...store.organizations, o];
	addAudit('admin.organization_created', `${o.name} · ${plan}`);
	persist();
}

export function addBrand(name: string) {
	if (!name.trim()) return;
	store.brands = [...store.brands, name.trim()];
	addAudit('admin.brand_created', name.trim());
	persist();
}

export function updatePolicies(patch: Partial<Policy>) {
	store.policies = { ...store.policies, ...patch };
	addAudit('admin.policy_updated', Object.keys(patch).join(', '));
	persist();
}

export function updateQuota(limit: number) {
	store.quota.limit = Math.max(100, Math.round(limit));
	addAudit('admin.quota_updated', `limit → ${store.quota.limit}`);
	persist();
}

export function kpiSummary() {
	const active = store.campaigns.filter((c) => c.status === 'running' || c.status === 'review').length;
	const review = store.assets.filter((a) => a.status === 'qc_pending' || a.status === 'rendered').length;
	const approved = store.assets.filter((a) => a.status === 'approved').length;
	return {
		activeCampaigns: active,
		reviewAssets: review,
		approvedAssets: approved,
		renderSuccess: store.assets.length ? Math.round((approved / store.assets.length) * 100) : 0,
		totalAssets: store.assets.length
	};
}

export function estimatedCost() {
	return (store.quota.used * 0.00042).toFixed(2);
}
