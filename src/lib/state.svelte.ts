import { browser } from '$app/env';
import {
	skills as seedSkills,
	franchises,
	audiences,
	objectives,
	autonomyLevels,
	ratioOptions,
	durationOptions
} from './data';
import type { Campaign, Source, Hook, Skill, Asset, BrandPresence } from './data';
import type { ContentAssessment, HookCandidate, TranscriptSegment } from './ingest-types';
import { formatDurationInput as clockDuration } from './analysis';
import { deleteBlob, clearBlobs } from './media';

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
	assetId?: string;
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

export type Preferences = {
	title: string;
	brief: string;
	objective: string;
	pipelineKey: 'auto' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
	franchise: string;
	audience: string;
	brand: string;
	visualFamily: string;
	brandLevel: BrandPresence;
	ratio: string;
	durationSec: number;
	variants: number;
	hookCount: number;
	captions: boolean;
	brandsIdentifier: boolean;
	cta: string;
	destination: string;
	autonomy: string;
	autoApprove: boolean;
	autoPublish: boolean;
	selectedSourceIds: string[];
};

export type RunStep = {
	key: string;
	name: string;
	status: 'pending' | 'running' | 'done' | 'failed' | 'skipped';
	detail?: string;
	startedAt?: number;
	finishedAt?: number;
};

export type ProductionRun = {
	id: string;
	pipelineKey: string;
	pipelineName: string;
	status: 'running' | 'complete' | 'failed';
	started: string;
	finished?: string;
	steps: RunStep[];
	log: string[];
	error?: string;
	output?: {
		campaignId: string;
		title: string;
		assetIds: string[];
		packageName: string;
		warnings: string[];
	};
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

export const brandPresenceOptions: { value: BrandPresence; label: string }[] = [
	{ value: 'subtle_editorial', label: 'Subtle editorial — story first, light branding' },
	{ value: 'balanced_brand', label: 'Balanced brand — clear E-WIN presence' },
	{ value: 'campaign_prominent', label: 'Campaign prominent — strong call to action' }
];

export const franchisesList = franchises;
export const audiencesList = audiences;
export const objectivesList = objectives;
export const autonomyList = autonomyLevels;
export const ratios = ratioOptions;
export const durations = durationOptions;

export const defaultPreferences: Preferences = {
	title: '',
	brief: '',
	objective: objectives[0],
	pipelineKey: 'auto',
	franchise: franchises[1],
	audience: audiences[0],
	brand: 'E-WIN (default)',
	visualFamily: visualFamilies[0],
	brandLevel: 'balanced_brand',
	ratio: '9:16',
	durationSec: 6,
	variants: 2,
	hookCount: 3,
	captions: true,
	brandsIdentifier: true,
	cta: 'Learn more at ewinproject.org',
	destination: 'E-WIN Opportunity Radar',
	autonomy: autonomyLevels[1],
	autoApprove: true,
	autoPublish: false,
	selectedSourceIds: []
};

function seedPreferences(): Preferences {
	return { ...defaultPreferences, selectedSourceIds: [] };
}

function stamp() {
	return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

export function uid(prefix = 'x') {
	return prefix + Math.random().toString(36).slice(2, 10);
}

export const store = $state({
	campaigns: [] as Campaign[],
	sources: [] as Source[],
	hooks: [] as Hook[],
	skills: [...seedSkills] as Skill[],
	assets: [] as Asset[],
	preferences: seedPreferences() as Preferences,
	run: null as ProductionRun | null,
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
		brandLevel: 'balanced_brand' as BrandPresence,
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
			if (key === 'preferences' || key === 'run' || key === 'studio') continue;
			if (saved[key] !== undefined) (store as Record<string, unknown>)[key] = saved[key];
		}
		if (saved.preferences && typeof saved.preferences === 'object') {
			store.preferences = { ...defaultPreferences, ...saved.preferences };
			store.preferences.selectedSourceIds = Array.isArray(saved.preferences.selectedSourceIds)
				? saved.preferences.selectedSourceIds.filter((id: string) => store.sources.some((s) => s.id === id))
				: [];
		}
		if (saved.studio && typeof saved.studio === 'object') {
			store.studio = { ...store.studio, ...saved.studio, layers: { ...store.studio.layers, ...(saved.studio.layers ?? {}) } };
		}
		// Remove legacy sample records so the workspace only holds the user's own work.
		store.campaigns = store.campaigns.filter((c) => !c.seed);
		store.sources = store.sources.filter((s) => !s.seed);
		store.hooks = store.hooks.filter((h) => !h.seed);
		store.assets = store.assets.filter((a) => !a.seed);
		if (saved.run && typeof saved.run === 'object') {
			const run = saved.run as ProductionRun;
			if (run.status === 'running') {
				run.status = 'failed';
				run.error = 'This run was interrupted by a page reload. Run the pipeline again.';
				for (const step of run.steps ?? []) {
					if (step.status === 'running') step.status = 'failed';
				}
			}
			store.run = run;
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

export async function resetDemoData() {
	try {
		localStorage.removeItem(KEY);
	} catch {
		// ignore
	}
	await clearBlobs();
	hydrated = false;
	location.reload();
}

export function updatePreferences(patch: Partial<Preferences>) {
	store.preferences = { ...store.preferences, ...patch };
	persist();
}

export function addAudit(action: string, detail: string) {
	store.audit.unshift({ id: uid('e'), ts: stamp(), action, detail });
	store.audit = store.audit.slice(0, 200);
	persist();
}

export function addLog(line: string) {
	if (!store.run) return;
	store.run.log = [...store.run.log, `[${new Date().toLocaleTimeString()}] ${line}`];
}

export function createCampaign(input: {
	name?: string;
	brief: string;
	audience: string;
	franchise: string;
	objective?: string;
	autonomy?: string;
	keywords?: string[];
	angles?: string[];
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
		franchise: input.franchise,
		objective: input.objective,
		autonomy: input.autonomy,
		keywords: input.keywords,
		angles: input.angles
	};
	store.campaigns = [c, ...store.campaigns];
	addAudit('campaign.created', `${c.id} · ${c.name}`);
	persist();
	return store.campaigns[0];
}

export function setCampaignStatus(id: string, status: Campaign['status']) {
	const c = store.campaigns.find((x) => x.id === id);
	if (!c) return;
	c.status = status;
	addAudit('campaign.status_changed', `${id} → ${status}`);
	persist();
}

export function syncCampaignAssetCount(campaignId: string) {
	const c = store.campaigns.find((x) => x.id === campaignId);
	if (!c) return;
	c.assets = store.assets.filter((a) => a.campaignId === campaignId && a.status !== 'rejected').length;
}

export function addSource(input: {
	title: string;
	type: Source['type'];
	platform: string;
	rights?: Source['rights'];
	duration?: string;
	kind?: Source['kind'];
	url?: string;
	fileName?: string;
	mime?: string;
	sizeBytes?: number;
	width?: number;
	height?: number;
	durationSec?: number;
	transcriptText?: string;
	peaks?: number[];
	blobId?: string;
	posterBlobId?: string;
	author?: string;
	description?: string;
	thumbnail?: string;
	language?: string;
	captionType?: string;
	fetchedAt?: string;
	markdown?: string;
	script?: string;
	srt?: string;
	vtt?: string;
	segments?: TranscriptSegment[];
	assessment?: ContentAssessment;
	hooks?: HookCandidate[];
	warnings?: string[];
}): Source {
	// The first real source replaces the sample source library, so live data takes over automatically.
	if (!store.sources.some((s) => !s.seed)) {
		store.sources = store.sources.filter((s) => !s.seed);
		store.hooks = store.hooks.filter((h) => !h.seed);
		store.preferences.selectedSourceIds = [];
	}
	const s: Source = {
		id: uid('s'),
		title: input.title.trim(),
		type: input.type,
		platform: input.platform,
		rights: input.rights ?? 'pending_review',
		duration: input.duration || formatInputDuration(input.durationSec),
		transcript: Boolean(input.transcriptText || input.markdown || input.script),
		kind: input.kind ?? (input.type === 'url' ? 'link' : 'document'),
		url: input.url,
		fileName: input.fileName,
		mime: input.mime,
		sizeBytes: input.sizeBytes,
		width: input.width,
		height: input.height,
		durationSec: input.durationSec,
		transcriptText: input.transcriptText,
		peaks: input.peaks,
		blobId: input.blobId,
		posterBlobId: input.posterBlobId,
		author: input.author,
		description: input.description,
		thumbnail: input.thumbnail,
		language: input.language,
		captionType: input.captionType,
		fetchedAt: input.fetchedAt || new Date().toISOString(),
		markdown: input.markdown,
		script: input.script,
		srt: input.srt,
		vtt: input.vtt,
		segments: input.segments,
		assessment: input.assessment,
		hooks: input.hooks,
		warnings: input.warnings,
		createdAt: new Date().toISOString()
	};
	store.sources = [s, ...store.sources];
	if (!store.preferences.selectedSourceIds.includes(s.id)) {
		store.preferences.selectedSourceIds = [...store.preferences.selectedSourceIds, s.id];
	}
	addAudit('source.registered', `${s.id} · ${s.title}`);
	persist();
	return store.sources[0];
}

function formatInputDuration(seconds: number | undefined) {
	if (!seconds || !Number.isFinite(seconds)) return '—';
	return clockDuration(seconds);
}

export async function removeSource(id: string) {
	const s = store.sources.find((x) => x.id === id);
	if (!s) return;
	store.sources = store.sources.filter((x) => x.id !== id);
	store.preferences.selectedSourceIds = store.preferences.selectedSourceIds.filter((x) => x !== id);
	await deleteBlob(s.blobId);
	await deleteBlob(s.posterBlobId);
	addAudit('source.removed', `${id} · ${s.title}`);
	persist();
}

export function toggleSourceSelection(id: string, selected?: boolean) {
	const has = store.preferences.selectedSourceIds.includes(id);
	const next = selected ?? !has;
	store.preferences.selectedSourceIds = next
		? [...store.preferences.selectedSourceIds, id]
		: store.preferences.selectedSourceIds.filter((x) => x !== id);
	persist();
}

export function setSourceRights(id: string, rights: Source['rights']) {
	const s = store.sources.find((x) => x.id === id);
	if (!s) return;
	s.rights = rights;
	addAudit('rights.status_changed', `${id} → ${rights}`);
	if (rights !== 'cleared') {
		// Rights restrictions propagate to dependent derivatives.
		for (const a of store.assets) {
			if (a.status === 'approved' && (a.sourceIds ?? []).includes(id)) {
				a.status = 'qc_pending';
				a.notes = 'Rights changed after approval. Review again before export.';
			}
		}
	}
	persist();
}

export function updateSourceTranscript(id: string, text: string) {
	const s = store.sources.find((x) => x.id === id);
	if (!s) return;
	s.transcriptText = text.trim();
	s.transcript = s.transcriptText.length > 0 || Boolean(s.markdown) || Boolean(s.script);
	addAudit('source.transcript_updated', `${id} · ${s.transcriptText.length} characters`);
	persist();
}

/** Merge edited content, transcript, assessment or hooks into a source. */
export function updateSourceContent(id: string, patch: Partial<Source>): Source | undefined {
	const s = store.sources.find((x) => x.id === id);
	if (!s) return undefined;
	Object.assign(s, patch);
	s.transcript = Boolean(s.transcriptText || s.markdown || s.script);
	s.duration = patch.duration || formatInputDuration(s.durationSec);
	persist();
	return s;
}

/** Add unique hook candidates from a source to the ranked hook lab. */
export function addSourceHooks(sourceId: string, candidates: HookCandidate[], limit = 6): number {
	const existing = new Set(store.hooks.map((h) => h.text.trim().toLowerCase()));
	let added = 0;
	for (const candidate of candidates) {
		if (added >= limit) break;
		const key = candidate.text.trim().toLowerCase();
		if (!key || existing.has(key)) continue;
		existing.add(key);
		addHook(candidate.text, sourceId, candidate.timeRange);
		added += 1;
	}
	if (added) {
		addAudit('source.hooks_added', `${sourceId} · ${added} candidate(s)`);
		persist();
	}
	return added;
}

export function dropSeedWorkspace() {
	store.sources = store.sources.filter((s) => !s.seed);
	store.hooks = store.hooks.filter((h) => !h.seed);
	store.assets = store.assets.filter((a) => !a.seed);
	store.campaigns = store.campaigns.filter((c) => !c.seed);
	store.preferences.selectedSourceIds = [];
	addAudit('workspace.sample_removed', 'Sample records removed; the workspace now holds your own data.');
	persist();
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
	return store.hooks[0];
}

export function rescoreHooks() {
	store.hooks = store.hooks.map((h, i) => {
		const next = scoreHookText(h.text, i + 1 + Math.floor(Math.random() * 5));
		return { ...h, score: next.score, dimensions: next.dimensions };
	});
	addAudit('hooks.rescored', `${store.hooks.length} candidates rescored`);
}

export function renderAsset(input: {
	name: string;
	type: Asset['type'];
	format: string;
	duration?: string;
	status?: Asset['status'];
	campaignId?: string;
	hook?: string;
	ratio?: string;
	mime?: string;
	downloadName?: string;
	sourceIds?: string[];
	sizeBytes?: number;
	notes?: string;
}): Asset {
	const a: Asset = {
		id: uid('a'),
		name: input.name,
		type: input.type,
		format: input.format,
		status: input.status ?? 'qc_pending',
		duration: input.duration,
		campaignId: input.campaignId,
		hook: input.hook,
		ratio: input.ratio,
		mime: input.mime,
		downloadName: input.downloadName,
		sourceIds: input.sourceIds,
		sizeBytes: input.sizeBytes,
		notes: input.notes,
		createdAt: new Date().toISOString()
	};
	store.assets = [a, ...store.assets];
	addAudit('asset.rendered', `${a.id} · ${a.name}`);
	return store.assets[0];
}

export function setAssetStatus(id: string, status: Asset['status']) {
	const a = store.assets.find((x) => x.id === id);
	if (!a) return;
	a.status = status;
	if (a.campaignId) syncCampaignAssetCount(a.campaignId);
	addAudit(`asset.${status}`, `${id} · ${a.name}`);
	persist();
}

export function removeAsset(id: string) {
	const a = store.assets.find((x) => x.id === id);
	if (!a) return;
	store.assets = store.assets.filter((x) => x.id !== id);
	store.posts = store.posts.filter((p) => p.assetId !== id);
	if (a.campaignId) syncCampaignAssetCount(a.campaignId);
	if (store.run?.output?.assetIds) {
		store.run.output.assetIds = store.run.output.assetIds.filter((assetId) => assetId !== id);
	}
	addAudit('asset.removed', `${id} · ${a.name}`);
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
	const approved = asset?.status === 'approved';
	const post: PublishPost = {
		id: uid('p'),
		asset: asset?.name ?? assetId,
		assetId,
		platform,
		when: when || stamp(),
		status: approved && !store.policies.approvalRequired ? 'scheduled' : 'awaiting_approval'
	};
	store.posts = [post, ...store.posts];
	addAudit('publish.scheduled', `${post.platform} · ${post.asset} · ${post.status}`);
	persist();
	return post;
}

export function approvePost(id: string) {
	const post = store.posts.find((p) => p.id === id);
	if (!post) return;
	post.status = 'scheduled';
	addAudit('publish.approved', `${post.platform} · ${post.asset}`);
	persist();
}

export function removePost(id: string) {
	store.posts = store.posts.filter((p) => p.id !== id);
	addAudit('publish.removed', id);
	persist();
}

export function addAdminUser(input: { name: string; email: string; role: AdminUser['role']; org: string }): AdminUser {
	const u: AdminUser = { id: uid('u'), name: input.name.trim(), email: input.email.trim(), role: input.role, org: input.org, status: 'invited' };
	store.adminUsers = [...store.adminUsers, u];
	addAudit('admin.user_invited', `${u.email} · ${u.role} · ${u.org}`);
	persist();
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
