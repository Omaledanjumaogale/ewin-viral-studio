import { browser } from '$app/env';
import {
	store,
	uid,
	addAudit,
	addLog,
	updatePreferences,
	createCampaign,
	addHook,
	renderAsset,
	schedulePost,
	syncCampaignAssetCount,
	persist,
	scoreHookText,
	type Preferences,
	type ProductionRun,
	type RunStep
} from './state.svelte';
import type { Asset, Campaign, Hook, Source } from './data';
import { getBlob, putBlob, loadImageBitmap, formatDuration, formatBytes } from './media';
import { ratioDimensions, alternateRatio, renderPosterBlob, renderVideoBlob, supportsVideoRender, type RenderScene } from './render';

export const PIPELINE_ORDER = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;

export type StepKey =
	| 'validate'
	| 'rights'
	| 'sources'
	| 'research'
	| 'hooks'
	| 'campaign'
	| 'render'
	| 'derivatives'
	| 'qc'
	| 'package';

const BASE_STEPS: Record<StepKey, string> = {
	validate: 'Validate brief & preferences',
	rights: 'Rights gate check',
	sources: 'Load sources, transcripts & media',
	research: 'Extract keywords & research angles',
	hooks: 'Generate & score hooks',
	campaign: 'Create campaign & production matrix',
	render: 'Render posters & video variants',
	derivatives: 'Build captions, copy & manifest files',
	qc: 'Run quality checks',
	package: 'Package outputs'
};

export type PipelineDef = {
	key: string;
	name: string;
	summary: string;
	steps: { key: StepKey; name: string }[];
};

function makePipeline(key: string, name: string, summary: string, labels: Partial<Record<StepKey, string>>): PipelineDef {
	return {
		key,
		name,
		summary,
		steps: (Object.keys(BASE_STEPS) as StepKey[]).map((stepKey) => ({ key: stepKey, name: labels[stepKey] ?? BASE_STEPS[stepKey] }))
	};
}

export const PIPELINES: Record<string, PipelineDef> = {
	A: makePipeline('A', 'Topic → Campaign (A)', 'Turn a topic or brief into a complete multi-format campaign package.', {}),
	B: makePipeline('B', 'URL / upload → finished assets (B)', 'Use one authorised link or uploaded media file as the creative source.', {
		validate: 'Validate link / upload & preferences',
		sources: 'Load media, transcript & poster frame',
		campaign: 'Create campaign & storyboard variants'
	}),
	C: makePipeline('C', 'Multi-source editorial (C)', 'Combine several cleared sources into one editorial package.', {
		validate: 'Validate sources & editorial brief',
		sources: 'Collect cleared sources & transcripts',
		research: 'Cluster themes & draft editorial angles'
	}),
	D: makePipeline('D', 'Batch creative variations (D)', 'Produce distinct hook, ratio and palette variants for testing.', {
		validate: 'Validate brief & variation limits',
		campaign: 'Build varied campaign matrix',
		render: 'Render variations in sequence'
	}),
	E: makePipeline('E', 'Audio-to-content (E)', 'Turn a cleared song, voice note or podcast into captioned video and copy.', {
		sources: 'Load audio peaks & transcript',
		render: 'Render waveform visualizer & captions'
	}),
	F: makePipeline('F', 'Film editorial (F)', 'Cut an editorial package from a licensed film or long video.', {
		sources: 'Index footage, poster frame & transcript',
		research: 'Draft editorial angles within licence limits'
	}),
	G: makePipeline('G', 'Repackaging from master (G)', 'Repurpose an approved master or image into new ratios, captions and copy.', {
		sources: 'Load approved master or image',
		research: 'Extract repackaging angles'
	})
};

export const pipelineChoices = [
	{ value: 'auto', label: 'Auto — pick the best pipeline from my sources and objective' },
	...PIPELINE_ORDER.map((key) => ({
		value: key,
		label: `${PIPELINES[key].name} — ${PIPELINES[key].summary}`
	}))
];

export function resolvePipelineKey(prefs: Preferences, sources: Source[]): string {
	if (prefs.pipelineKey !== 'auto' && PIPELINES[prefs.pipelineKey]) return prefs.pipelineKey;
	// Use only the selected sources when a selection exists, so auto-pick follows
	// the user's explicit choices and ignores unselected or sample entries.
	const effectiveSources = prefs.selectedSourceIds?.length
		? sources.filter((s) => prefs.selectedSourceIds.includes(s.id))
		: sources;
	const kinds = new Set(effectiveSources.map((s) => s.kind ?? (s.type === 'url' ? 'link' : 'document')));
	if (prefs.objective === 'Audio-to-content' || (kinds.has('audio') && !kinds.has('video') && !kinds.has('image'))) return 'E';
	if (prefs.objective === 'Repackaging from master') return 'G';
	if (kinds.has('audio') && kinds.has('video')) return 'E';
	if (effectiveSources.length >= 2 && kinds.has('document') && !kinds.has('image')) return 'C';
	if (effectiveSources.length === 1 && (kinds.has('video') || kinds.has('image'))) return 'B';
	if (effectiveSources.length >= 2 && kinds.has('video')) return 'F';
	if (prefs.variants >= 3) return 'D';
	return 'A';
}

export function describeSource(source: Source) {
	const parts: string[] = [];
	parts.push(source.kind ?? (source.type === 'url' ? 'link' : 'document'));
	if (source.duration && source.duration !== '—') parts.push(source.duration);
	if (source.width && source.height) parts.push(`${source.width}×${source.height}`);
	if (source.sizeBytes) parts.push(formatBytes(source.sizeBytes));
	if (source.transcriptText) parts.push('transcript');
	else if (source.kind === 'audio' && source.peaks?.length) parts.push('waveform');
	return parts.join(' · ');
}

const STOP_WORDS = new Set(
	'the a an and or but if then than that this these those of to in on for with without from by as at is are was were be been being it its you your we our they their he she his her them i me my will would can could should not no so very just about into over more most what why how when where who which while do does did have has had make makes made new using use used fail fails failed first second third show shows explain explains answer answers because real describe describes work works example plain clear numbers need needs want wants'.split(
		' '
	)
);

function keywordsFrom(texts: string[]): string[] {
	const counts = new Map<string, number>();
	for (const text of texts) {
		for (const raw of text.toLowerCase().match(/[a-z][a-z0-9'-]{2,}/g) ?? []) {
			const word = raw.replace(/^['-]+|['-]+$/g, '');
			if (word.length < 4 || STOP_WORDS.has(word)) continue;
			counts.set(word, (counts.get(word) ?? 0) + 1);
		}
	}
	return [...counts.entries()]
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.slice(0, 8)
		.map(([word]) => word);
}

function splitSentences(text: string): string[] {
	return text
		.replace(/\s+/g, ' ')
		.split(/(?<=[.!?])\s+|\n+/)
		.map((s) => s.trim())
		.filter((s) => s.length >= 24 && s.length <= 130);
}

function capitalise(text: string) {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

function clock(seconds: number) {
	const t = Math.max(0, Math.round(seconds));
	return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function srtTime(seconds: number, sep = ',') {
	const t = Math.max(0, seconds);
	const h = Math.floor(t / 3600);
	const m = Math.floor((t % 3600) / 60);
	const s = Math.floor(t % 60);
	const ms = Math.round((t - Math.floor(t)) * 1000);
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(ms).padStart(3, '0')}`;
}

function closeSourceImage(image: CanvasImageSource | null) {
	const bitmap = image as ImageBitmap | null;
	if (bitmap && typeof bitmap.close === 'function') bitmap.close();
}

function slugify(text: string) {
	return (
		text
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')
			.slice(0, 48) || 'ewin-campaign'
	);
}

function pause(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

type Variant = {
	index: number;
	hook: string;
	ratio: string;
	title: string;
};

type RunContext = {
	pipeline: PipelineDef;
	selected: Source[];
	cleared: Source[];
	blocked: Source[];
	transcripts: string;
	sourceImage: CanvasImageSource | null;
	peaks?: number[];
	keywords: string[];
	angles: string[];
	hooks: Hook[];
	campaign: Campaign | null;
	variants: Variant[];
	captionLines: string[];
	assets: Asset[];
	warnings: string[];
	slug: string;
};

function buildHooks(prefs: Preferences, cleared: Source[], transcriptText: string, keywords: string[]) {
	const candidates: { text: string; source: string }[] = [];
	const seen = new Set<string>();
	const push = (text: string, source: string) => {
		const clean = text.trim().replace(/\s+/g, ' ');
		const key = clean.toLowerCase().slice(0, 48);
		if (clean.length < 18 || seen.has(key)) return;
		seen.add(key);
		candidates.push({ text: clean, source });
	};
	for (const s of cleared) {
		for (const sentence of splitSentences(s.transcriptText ?? '')) push(sentence, s.id);
	}
	for (const sentence of splitSentences(transcriptText)) push(sentence, cleared[0]?.id ?? 'brief');
	for (const sentence of splitSentences(prefs.brief)) push(sentence, cleared[0]?.id ?? 'brief');

	const kw = keywords[0] ?? 'this topic';
	const kw2 = keywords[1] ?? kw;
	const audience = prefs.audience.toLowerCase();
	const year = new Date().getFullYear();
	const sourceId = cleared[0]?.id ?? 'brief';
	const templates = [
		`The truth about ${kw} that most ${audience} never hear.`,
		`3 ${kw} habits that change your first year.`,
		`Why ${kw} matters more than your degree in ${year}.`,
		`Stop doing this if you want to win with ${kw}.`,
		`${capitalise(kw)} vs ${kw2}: what most people get wrong.`
	];
	for (const tpl of templates) push(tpl, sourceId);

	const scored = candidates
		.map((c) => ({ ...c, ...scoreHookText(c.text) }))
		.sort((a, b) => b.score - a.score);

	const count = Math.max(1, Math.min(6, Math.round(prefs.hookCount)));
	const picked = scored.slice(0, count);
	const mediaSource = cleared.find((s) => s.durationSec && s.durationSec > 0);
	const total = mediaSource?.durationSec ?? 60;
	return picked.map((item, i) => {
		const start = Math.floor((i * total) / Math.max(1, picked.length));
		const end = Math.min(total, start + 12);
		return {
			text: item.text,
			score: item.score,
			dimensions: item.dimensions,
			source: item.source,
			timeRange: cleared.some((s) => s.id === item.source) ? `${clock(start)}–${clock(end)}` : '--:--'
		};
	});
}

function buildResearch(prefs: Preferences, keywords: string[]) {
	const kw = keywords[0] ?? 'the topic';
	const kw2 = keywords[1] ?? 'clear thinking';
	const audience = prefs.audience;
	return [
		`Practical guide — what ${audience} should know about ${kw} in three plain steps.`,
		`Myth vs fact — the most common mistake ${audience.toLowerCase()} make with ${kw}.`,
		`Human story — one real example of ${kw} changing someone's first year.`,
		`Contrarian angle — why ${kw2} matters more than ${kw} alone.`,
		`Fast explainer — one thing to do today with ${kw}.`
	];
}

function buildBundle(ctx: RunContext, prefs: Preferences, headers: string[], keywords: string[]) {
	const campaign = ctx.campaign!;
	const hookList = ctx.hooks.map((h, i) => `${i + 1}. "${h.text}" — score ${h.score.toFixed(2)} (${h.source}, ${h.timeRange})`).join('\n');
	const angleList = ctx.angles.map((a, i) => `${i + 1}. ${a}`).join('\n');
	const variantList = ctx.variants
		.map((v, i) => `- Variant ${i + 1} (${v.ratio}, ${prefs.visualFamily}, ${prefs.brandLevel.replace(/_/g, ' ')}): "${v.hook}"`)
		.join('\n');
	const titles = ctx.variants.map((v, i) => `${i + 1}. ${v.title}`).join('\n');
	const hashtags = [...new Set([...keywords.slice(0, 5), prefs.franchise, 'EWIN'].map((k) => `#${k.replace(/[^a-zA-Z0-9]/g, '')}`))].join(' ');
	const sourceList = ctx.cleared.map((s) => `- ${s.id}: ${s.title} (${s.platform}, rights: ${s.rights})`).join('\n');
	const description = `${prefs.brief.trim()}\n\n${ctx.angles[0] ?? ''}\n\nWatch the short version, then explore ${prefs.destination}.\n\n${hashtags}`;

	return `# ${campaign.name}

Generated by E-WIN Viral Studio on ${new Date().toISOString()}
Pipeline: ${ctx.pipeline.name}
Objective: ${prefs.objective}
Franchise: ${prefs.franchise}
Audience: ${prefs.audience}
Brand: ${prefs.brand}
Visual family: ${prefs.visualFamily}
Brand presence: ${prefs.brandLevel.replace(/_/g, ' ')}
Primary ratio: ${prefs.ratio}
Duration per variant: ${prefs.durationSec}s
Autonomy: ${prefs.autonomy}

## Brief

${prefs.brief.trim()}

## Hooks (real scores)

${hookList}

## Research angles

${angleList}

## Titles

${titles}

## Description

${description}

## Hashtags

${hashtags}

## Variants

${variantList}

## Sources and rights

${sourceList || '- No cleared sources'}

## Status

${headers.join('\n')}

## Files in this package

${ctx.assets.map((a) => `- ${a.downloadName ?? a.name} (${a.type}, ${a.format}, ${a.status})`).join('\n')}
`;
}

async function addAsset(input: Parameters<typeof renderAsset>[0], blob: Blob): Promise<Asset> {
	const asset = renderAsset(input);
	await putBlob(asset.id, blob);
	asset.sizeBytes = blob.size;
	asset.mime = input.mime ?? blob.type;
	return asset;
}

function textBlob(content: string, type: string) {
	return new Blob([content], { type });
}

export async function runProduction(): Promise<{ ok: boolean; error?: string }> {
	if (!browser) return { ok: false, error: 'The pipeline runs in your browser. Open this page in a browser to start it.' };
	if (store.run?.status === 'running') return { ok: false, error: 'A production run is already in progress.' };

	const prefs = store.preferences;
	const selected = store.sources.filter((s) => prefs.selectedSourceIds.includes(s.id));
	const pipelineKey = resolvePipelineKey(prefs, selected.length ? selected : store.sources);
	const pipeline = PIPELINES[pipelineKey];

	const steps: RunStep[] = pipeline.steps.map((s) => ({ key: s.key, name: s.name, status: 'pending' }));
	store.run = {
		id: uid('run'),
		pipelineKey,
		pipelineName: pipeline.name,
		status: 'running',
		started: new Date().toLocaleString(),
		steps,
		log: []
	};
	const run = store.run;
	addAudit('pipeline.started', `${pipeline.name} · ${run.id}`);
	persist();

	const ctx: RunContext = {
		pipeline,
		selected: [],
		cleared: [],
		blocked: [],
		transcripts: '',
		sourceImage: null,
		keywords: [],
		angles: [],
		hooks: [],
		campaign: null,
		variants: [],
		captionLines: [],
		assets: [],
		warnings: [],
		slug: 'ewin-campaign'
	};

	const handlers: Record<StepKey, (step: RunStep) => Promise<void>> = {
		validate: async (step) => {
			const p = store.preferences;
			if (!p.brief.trim() || p.brief.trim().length < 8) {
				throw new Error('Add a campaign brief with at least 8 characters in section 02 — Production settings.');
			}
			if (!Number.isFinite(p.durationSec) || p.durationSec < 2) throw new Error('Choose a render duration in section 02.');
			if (store.quota.used + 12 > store.quota.limit) {
				throw new Error('The monthly credit limit is reached. Raise it in Administration → Quotas & policies, or reset the sample workspace.');
			}
			let ids = p.selectedSourceIds.filter((id) => store.sources.some((s) => s.id === id));
			if (!ids.length) {
				ids = store.sources.filter((s) => s.rights === 'cleared').map((s) => s.id);
				if (!ids.length) throw new Error('Select at least one source in section 01 and set its rights status to "cleared".');
				updatePreferences({ selectedSourceIds: ids });
				addLog(`No source was ticked, so all ${ids.length} cleared source(s) were selected automatically.`);
			}
			// The first real production run replaces the sample workspace records.
			if (!store.assets.some((a) => !a.seed)) {
				store.assets = store.assets.filter((a) => !a.seed);
				store.campaigns = store.campaigns.filter((c) => !c.seed);
				addLog('Sample assets and campaigns removed. Your live production data now fills the workspace.');
			}
			if (!store.hooks.some((h) => !h.seed)) store.hooks = store.hooks.filter((h) => !h.seed);
			ctx.selected = store.sources.filter((s) => ids.includes(s.id));
			step.detail = `Brief accepted · ${ctx.selected.length} source(s) selected · ${pipeline.name}`;
			addLog(`Pipeline selected: ${pipeline.name} (${pipelineKey}).`);
		},
		rights: async (step) => {
			const clear = ctx.selected.filter((s) => s.rights === 'cleared');
			ctx.cleared = clear;
			ctx.blocked = ctx.selected.filter((s) => s.rights !== 'cleared');
			if (!clear.length) {
				throw new Error(
					`No selected source passed the rights gate. Set the rights status of at least one selected source to "cleared" in section 01.${
						ctx.blocked.length ? ` Blocked: ${ctx.blocked.map((s) => `${s.id} (${s.rights})`).join(', ')}.` : ''
					}`
				);
			}
			if (ctx.blocked.length) {
				ctx.warnings.push(`${ctx.blocked.length} selected source(s) were blocked by the rights gate: ${ctx.blocked.map((s) => s.id).join(', ')}.`);
				addLog(`Rights gate blocked ${ctx.blocked.length} source(s) that are not cleared.`);
			}
			step.detail = `${clear.length} cleared source(s) passed the rights gate${ctx.blocked.length ? ` · ${ctx.blocked.length} blocked` : ''}`;
		},
		sources: async (step) => {
			const texts: string[] = [];
			let transcriptCount = 0;
			for (const s of ctx.cleared) {
				let text = s.transcriptText?.trim() || s.script?.trim() || s.markdown?.trim() || '';
				if (!text && s.blobId && (s.kind === 'document' || s.kind === 'link' || !s.kind)) {
					const blob = await getBlob(s.blobId);
					if (blob) text = (await blob.text()).trim();
				}
				if (text) {
					texts.push(text);
					transcriptCount += 1;
				}
				if (!ctx.sourceImage) {
					if (s.kind === 'image') ctx.sourceImage = await loadImageBitmap(await getBlob(s.blobId));
					else if (s.posterBlobId) ctx.sourceImage = await loadImageBitmap(await getBlob(s.posterBlobId));
				}
				if (s.kind === 'audio' && s.peaks?.length) ctx.peaks = s.peaks;
			}
			ctx.transcripts = texts.join('\n');
			step.detail = `${ctx.cleared.length} source(s) loaded · ${transcriptCount} transcript(s) · ${ctx.sourceImage ? 'real media frame attached' : 'template visuals'}${ctx.peaks?.length ? ' · waveform ready' : ''}`;
			addLog(`Loaded ${ctx.cleared.length} cleared source(s); ${transcriptCount} transcript(s) available for hook detection.`);
		},
		research: async (step) => {
			const p = store.preferences;
			ctx.keywords = keywordsFrom([p.brief, ctx.transcripts]);
			ctx.angles = buildResearch(p, ctx.keywords);
			step.detail = `${ctx.keywords.length} keyword(s): ${ctx.keywords.slice(0, 4).join(', ') || 'brief terms'} · ${ctx.angles.length} research angles drafted`;
			addLog(`Research brief built from the brief${ctx.transcripts ? ' and source transcripts' : ''}.`);
		},
		hooks: async (step) => {
			const p = store.preferences;
			const generated = buildHooks(p, ctx.cleared, ctx.transcripts, ctx.keywords);
			ctx.hooks = generated.map((h) => addHook(h.text, h.source, h.timeRange));
			// Score returned by addHook may differ slightly from the pre-sort calculation; keep the sorted order from the engine.
			ctx.hooks = generated
				.map((g) => store.hooks.find((h) => !h.seed && h.text === g.text))
				.filter((h): h is Hook => Boolean(h))
				.sort((a, b) => b.score - a.score);
			step.detail = `${ctx.hooks.length} hook(s) ranked · top: "${ctx.hooks[0]?.text ?? ''}" (${ctx.hooks[0]?.score.toFixed(2) ?? '—'})`;
			addLog('Hook detection and scoring finished.');
		},
		campaign: async (step) => {
			const p = store.preferences;
			const campaign = createCampaign({
				name: p.title.trim() || ctx.hooks[0]?.text.slice(0, 62) || p.brief.trim().split(/[.\n]/)[0],
				brief: p.brief,
				audience: p.audience,
				franchise: p.franchise,
				objective: p.objective,
				autonomy: p.autonomy,
				keywords: ctx.keywords,
				angles: ctx.angles
			});
			campaign.status = 'running';
			ctx.campaign = campaign;
			ctx.slug = slugify(campaign.name || p.brief);
			const count = Math.max(1, Math.min(3, Math.round(p.variants) || 1));
			const hooks = ctx.hooks.length ? ctx.hooks : [{ text: p.brief.trim().slice(0, 80), score: 0, dimensions: { curiosity: 0, clarity: 0, surprise: 0, relevance: 0, context: 0 }, timeRange: '--:--', source: 'brief', id: 'fallback' }];
			ctx.variants = Array.from({ length: count }, (_, i) => {
				const hook = hooks[i % hooks.length].text;
				const ratio = i === 0 ? p.ratio : alternateRatio(p.ratio, i);
				return { index: i, hook, ratio, title: hook.replace(/[.!?]+$/, '') };
			});
			ctx.captionLines = [ctx.variants[0].hook, ...ctx.angles.slice(0, 2)];
			step.detail = `${ctx.variants.length} variant(s) · ${ctx.variants.map((v) => v.ratio).join(', ')} · ${p.durationSec}s each`;
			addLog(`Campaign "${campaign.name}" created with ${ctx.variants.length} variant(s).`);
		},
		render: async (step) => {
			const p = store.preferences;
			const campaign = ctx.campaign!;
			const canVideo = supportsVideoRender();
			if (!canVideo) {
				ctx.warnings.push('Video recording is not available in this browser. Poster images, captions and copy were still produced.');
				addLog('MediaRecorder is unavailable; skipping video encoding and keeping poster, caption and copy outputs.');
			}
			for (let i = 0; i < ctx.variants.length; i++) {
				const variant = ctx.variants[i];
				const dims = ratioDimensions(variant.ratio);
				const scene: RenderScene = {
					ratio: variant.ratio,
					title: campaign.name,
					franchise: p.franchise,
					brand: p.brand,
					hook: variant.hook,
					captionLines: [variant.hook, ...ctx.angles.slice(0, 2)],
					cta: p.cta,
					family: p.visualFamily,
					brandLevel: p.brandLevel,
					showBrand: p.brandsIdentifier,
					showCaptions: p.captions,
					palette: i,
					sourceImage: ctx.sourceImage,
					peaks: ctx.peaks,
					durationSec: p.durationSec,
					variantIndex: i
				};
				const prefix = `${ctx.slug}-v${i + 1}-${variant.ratio.replace(':', 'x')}`;
				const sourceIds = ctx.cleared.map((s) => s.id);

				step.detail = `Rendering poster ${i + 1}/${ctx.variants.length} · ${variant.ratio} (${dims.width}×${dims.height})`;
				const poster = await renderPosterBlob(scene);
				const posterAsset = await addAsset(
					{
						name: `${prefix}-poster.png`,
						type: 'image',
						format: variant.ratio,
						ratio: variant.ratio,
						mime: 'image/png',
						downloadName: `${prefix}-poster.png`,
						campaignId: campaign.id,
						hook: variant.hook,
						sourceIds
					},
					poster
				);
				ctx.assets.push(posterAsset);

				if (canVideo) {
					const result = await renderVideoBlob(scene, (progress) => {
						step.detail = `Rendering video ${i + 1}/${ctx.variants.length} · ${variant.ratio} · ${Math.round(progress * 100)}%`;
					});
					if (result.blob) {
						const ext = result.mime?.includes('mp4') ? 'mp4' : 'webm';
						const videoAsset = await addAsset(
							{
								name: `${prefix}.${ext}`,
								type: 'video',
								format: variant.ratio,
								ratio: variant.ratio,
								duration: formatDuration(p.durationSec),
								mime: result.mime,
								downloadName: `${prefix}.${ext}`,
								campaignId: campaign.id,
								hook: variant.hook,
								sourceIds
							},
							result.blob
						);
						ctx.assets.push(videoAsset);
					} else if (result.warning) {
						ctx.warnings.push(result.warning);
						addLog(`Video variant ${i + 1} skipped: ${result.warning}`);
					}
				}
				await pause(80);
			}
			step.detail = `Rendered ${ctx.assets.length} media asset(s): ${ctx.assets.filter((a) => a.type === 'video').length} video, ${ctx.assets.filter((a) => a.type === 'image').length} poster`;
			addLog(`Rendered media for ${ctx.variants.length} variant(s).`);
			persist();
		},
		derivatives: async (step) => {
			const p = store.preferences;
			const campaign = ctx.campaign!;
			const sourceIds = ctx.cleared.map((s) => s.id);

			// Captions: spread the hook and angle lines across the chosen duration.
			const lines = [...ctx.captionLines, ...ctx.variants.slice(1).map((v) => v.hook)];
			const slot = p.durationSec / Math.max(1, lines.length);
			const srt = lines
				.map((line, i) => `${i + 1}\n${srtTime(i * slot)} --> ${srtTime((i + 1) * slot)}\n${line}\n`)
				.join('\n');
			const vtt = `WEBVTT\n\n${lines
				.map((line, i) => `${srtTime(i * slot, '.')} --> ${srtTime((i + 1) * slot, '.')}\n${line}\n`)
				.join('\n')}`;

			const srtAsset = await addAsset(
				{
					name: `${ctx.slug}.srt`,
					type: 'caption',
					format: 'srt',
					mime: 'application/x-subrip',
					downloadName: `${ctx.slug}.srt`,
					campaignId: campaign.id,
					sourceIds
				},
				textBlob(srt, 'application/x-subrip')
			);
			const vttAsset = await addAsset(
				{
					name: `${ctx.slug}.vtt`,
					type: 'caption',
					format: 'vtt',
					mime: 'text/vtt',
					downloadName: `${ctx.slug}.vtt`,
					campaignId: campaign.id,
					sourceIds
				},
				textBlob(vtt, 'text/vtt')
			);
			const copy = buildBundle(
				ctx,
				p,
				[
					`- Assets generated: ${ctx.assets.length + 3}`,
					`- Sources used: ${ctx.cleared.map((s) => s.id).join(', ')}`,
					`- Warnings: ${ctx.warnings.length ? ctx.warnings.join(' ') : 'none'}`
				],
				ctx.keywords
			);
			const copyAsset = await addAsset(
				{
					name: `${ctx.slug}-copy-pack.md`,
					type: 'article',
					format: 'md',
					mime: 'text/markdown',
					downloadName: `${ctx.slug}-copy-pack.md`,
					campaignId: campaign.id,
					sourceIds
				},
				textBlob(copy, 'text/markdown')
			);
			ctx.assets.push(srtAsset, vttAsset, copyAsset);

			step.detail = `Built ${srtAsset.name}, ${vttAsset.name} and ${copyAsset.name}`;
			addLog('Captions (SRT + VTT) and the copy pack were written from the real run data.');
			persist();
		},
		qc: async (step) => {
			const p = store.preferences;
			const campaign = ctx.campaign!;
			const issues: string[] = [];
			for (const asset of ctx.assets) {
				const blob = await getBlob(asset.id);
				if (!blob || blob.size === 0) {
					issues.push(`${asset.name}: file data is missing`);
					continue;
				}
				if (asset.type === 'video' && blob.size < 1000) issues.push(`${asset.name}: video file is too small`);
				if (asset.type === 'caption' || asset.type === 'article') {
					const text = await blob.text();
					if (!text.trim()) issues.push(`${asset.name}: text file is empty`);
				}
				if (asset.type === 'image' && blob.size < 500) issues.push(`${asset.name}: image file is too small`);
			}
			for (const s of ctx.cleared) {
				const live = store.sources.find((x) => x.id === s.id);
				if (!live || live.rights !== 'cleared') issues.push(`Source ${s.id} is no longer cleared`);
			}
			const pass = issues.length === 0;
			const autoApprove = pass && p.autoApprove;
			for (const asset of ctx.assets) {
				if (!pass) {
					asset.status = 'rejected';
					asset.notes = issues.join('; ');
				} else {
					asset.status = autoApprove ? 'approved' : 'qc_pending';
				}
			}
			if (!pass) {
				syncCampaignAssetCount(campaign.id);
				persist();
				throw new Error(`Quality checks failed: ${issues.join('; ')}`);
			}
			campaign.status = autoApprove ? 'approved' : 'review';
			syncCampaignAssetCount(campaign.id);
			step.detail = `QC passed · ${ctx.assets.length} file(s) verified · ${autoApprove ? 'auto-approved' : 'waiting for review'}`;
			addLog(`Quality checks passed for ${ctx.assets.length} file(s).`);
		},
		package: async (step) => {
			const p = store.preferences;
			const campaign = ctx.campaign!;
			const pkg = `${ctx.slug}-package.zip`;

			store.skills = store.skills.map((s) => {
				if (['hook-detection', 'rights-gate', 'rendering', 'creative-diversity', 'ewin-destination-matching'].includes(s.id)) {
					return { ...s, invocations: s.invocations + 1 };
				}
				if (s.id === 'transcription' && ctx.transcripts) return { ...s, invocations: s.invocations + 1 };
				return s;
			});
			store.quota.used = Math.min(store.quota.limit, store.quota.used + 12);
			store.pipelines = [
				{
					id: run.id,
					pipeline: pipeline.name,
					status: 'complete' as const,
					started: run.started,
					steps: steps.map((s) => ({ name: s.name, status: 'done' as const }))
				},
				...store.pipelines
			].slice(0, 20);

			if (p.autoPublish) {
				if (!p.autoApprove) {
					ctx.warnings.push('Auto-publish skipped because auto-approve is off.');
				} else if (!store.policies.externalPublishing) {
					ctx.warnings.push('Auto-publish skipped: turn on "Allow external publishing (Level 3)" in Administration → Quotas & policies.');
				} else {
					const platform = store.platforms.find((pl) => pl.connected);
					const primary = ctx.assets.find((a) => a.type === 'video' && a.status === 'approved') ?? ctx.assets.find((a) => a.status === 'approved');
					if (platform && primary) {
						const post = schedulePost(primary.id, platform.name, '');
						addLog(`Auto-publish queued: ${primary.name} → ${platform.name} (${post.status}).`);
					} else {
						ctx.warnings.push('Auto-publish skipped: connect a platform and approve an asset first.');
					}
				}
			}

			run.output = {
				campaignId: campaign.id,
				title: campaign.name,
				assetIds: ctx.assets.map((a) => a.id),
				packageName: pkg,
				warnings: [...ctx.warnings]
			};
			run.status = 'complete';
			run.finished = new Date().toLocaleString();
			step.detail = `Package ready · ${ctx.assets.length} downloadable file(s) · ZIP name: ${pkg}`;
			addAudit('pipeline.completed', `${pipeline.name} · ${campaign.id} · ${ctx.assets.length} files`);
			addLog(`Run complete. ${ctx.assets.length} file(s) ready for download in section 04.`);
			closeSourceImage(ctx.sourceImage);
			ctx.sourceImage = null;
			persist();
		}
	};

	for (const def of pipeline.steps) {
		const step = run.steps.find((s) => s.key === def.key)!;
		step.status = 'running';
		step.startedAt = Date.now();
		step.detail = 'Working…';
		addLog(`▶ ${step.name}`);
		persist();
		await pause(120);
		try {
			await handlers[def.key](step);
			step.status = 'done';
			step.finishedAt = Date.now();
			persist();
			await pause(90);
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Unexpected pipeline error.';
			step.status = 'failed';
			step.detail = message;
			step.finishedAt = Date.now();
			run.status = 'failed';
			run.error = message;
			run.finished = new Date().toLocaleString();
			if (ctx.campaign && ctx.campaign.status === 'running') ctx.campaign.status = 'draft';
			closeSourceImage(ctx.sourceImage);
			ctx.sourceImage = null;
			addLog(`✗ ${step.name}: ${message}`);
			addAudit('pipeline.failed', `${pipeline.name} · ${message}`);
			persist();
			return { ok: false, error: message };
		}
	}

	if (run.status === 'running') {
		run.status = 'complete';
		run.finished = new Date().toLocaleString();
		persist();
	}
	return { ok: true };
}
