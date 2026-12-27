<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Toolkit from '#lib/components/Toolkit.svelte';
import PosterPreview from '#lib/components/PosterPreview.svelte';

	import MediaPreview from '#lib/components/MediaPreview.svelte';
	import {
		store,
		persist,
		updatePreferences,
		addSource,
		removeSource,
		toggleSourceSelection,
		setSourceRights,
		updateSourceTranscript,
		setAssetStatus,
		togglePlatform,
		schedulePost,
		approvePost,
		removePost,
		addHook,
		rescoreHooks,
		dropSeedWorkspace,
		estimatedCost,
		kpiSummary,
		createCampaign,
		audiencesList,
		objectivesList,
		autonomyList,
		franchisesList,
		ratios,
		durations,
		visualFamilies,
		brandPresenceOptions
	} from '#lib/state.svelte';
	import type { Asset, Source } from '#lib/data';
	import { probeUpload, putBlob, downloadAssetFile, downloadBlob, formatBytes } from '#lib/media';
	import { runProduction, PIPELINES, pipelineChoices, resolvePipelineKey, describeSource } from '#lib/pipeline';
	import { exportCampaignZip } from '#lib/export';
	import { notify } from '#lib/notify.svelte';

	const sections = [
		{ id: 'sources', n: '01', label: 'Sources' },
		{ id: 'settings', n: '02', label: 'Settings' },
		{ id: 'run', n: '03', label: 'Run' },
		{ id: 'outputs', n: '04', label: 'Outputs' },
		{ id: 'publish', n: '05', label: 'Publish' },
		{ id: 'insights', n: '06', label: 'Insights' }
	];

	const briefExamples = [
		'Turn trending AI skills into short explainer videos for young professionals.',
		'Explain student budgeting in three quick tips for first-year students.',
		'Share one graduate success story and the lesson behind it.',
		'Show how a simple weekly planning habit helps entrepreneurs stay focused.'
	];

	const exampleCtas = ['Learn more at ewinproject.org', 'Start your free E-WIN skill check', 'Join the E-WIN community today'];

	const pipelineEmoji: Record<string, string> = { A: '🌀', B: '📹', C: '📊', D: '🧪', E: '🎤', F: '📽️', G: '🖼️' };
	let lightMode = $state(false);

	onMount(() => {
		lightMode = document.documentElement.classList.contains('light');
		const ewinPlatform = new URL(window.location.href).searchParams.get('ewinPlatform');
		if (ewinPlatform) {
			void (async () => {
				try {
					const response = await fetch('/api/ewin/knowledge');
					if (!response.ok) return;
					const knowledge = (await response.json()) as { platforms?: { id: string; name: string; tagline: string; domain: string }[] };
					const platform = (knowledge.platforms ?? []).find((item) => item.id === ewinPlatform);
					if (!platform) return;
					const brief = `Create an E-WIN Project content piece for ${platform.name}: ${platform.tagline || 'explain the platform to E-WIN members and partners'}. Audience: E-WIN members and partners. Goal: explain the platform clearly and point readers to https://ewinproject.org/ecosystem#${platform.id}.`;
					updatePreferences({ brief, title: `${platform.name} on E-WIN Project`.slice(0, 62) });
				} catch {
					// Keep the member's own brief if E-WIN knowledge is unavailable.
				}
			})();
		}
	});

	function toggleTheme() {
		lightMode = !lightMode;
		document.documentElement.classList.toggle('light', lightMode);
		document.documentElement.classList.remove('dark');
		const meta = document.querySelector('meta[name="theme-color"]');
		if (meta) meta.setAttribute('content', lightMode ? '#F2F8F4' : '#07110C');
		try {
			localStorage.setItem('lightMode', lightMode ? 'true' : 'false');
			localStorage.removeItem('darkMode');
		} catch {
			// storage may be blocked; the theme still changes for this visit
		}
	}

	const rightsOptions: Source['rights'][] = ['cleared', 'pending_review', 'restricted', 'unknown', 'expired'];
	const rightsColor: Record<string, string> = {
		cleared: 'bg-[#0B8F45]/20 text-[#36D65C] border-[#36D65C]/30',
		pending_review: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30',
		restricted: 'bg-red-500/10 text-red-300 border-red-500/30',
		unknown: 'bg-gray-500/10 text-gray-300 border-gray-500/30',
		expired: 'bg-orange-500/10 text-orange-200 border-orange-500/30'
	};

	// Section 01 state
	let urlInput = $state('');
	let urlPlatform = $state('YouTube');
	let urlRights = $state<Source['rights']>('pending_review');
	let uploadRights = $state<Source['rights'] | 'licensed'>('cleared');
	let uploadBusy = $state(false);
	let sourceNotice = $state('');
	let sourceError = $state('');
	let transcriptEditId = $state('');
	let transcriptDraft = $state('');

	// Section 03/04 state
	let runError = $state('');
	let zipBusy = $state(false);
	let outputNotice = $state('');
	let hookCandidate = $state('');
	let hookSource = $state('');
	let hookNotice = $state('');

	// Section 05 state
	let pubAssetId = $state('');
	let pubPlatform = $state('youtube');
	let pubWhen = $state('');
	let pubNotice = $state('');

	const isRunning = $derived(store.run?.status === 'running');
	const selectedSources = $derived(store.sources.filter((s) => store.preferences.selectedSourceIds.includes(s.id)));
	const clearedSelected = $derived(selectedSources.filter((s) => s.rights === 'cleared'));
	const selectedCount = $derived(selectedSources.length);
	const clearedCount = $derived(clearedSelected.length);
	const blockedCount = $derived(selectedCount - clearedCount);
	const briefOk = $derived(store.preferences.brief.trim().length >= 8);
	const quotaOk = $derived(store.quota.used + 12 <= store.quota.limit);
	const autoPipelineKey = $derived(resolvePipelineKey({ ...store.preferences, pipelineKey: 'auto' }, selectedSources.length ? selectedSources : store.sources));
	const activePipeline = $derived(
		store.preferences.pipelineKey === 'auto'
			? PIPELINES[autoPipelineKey]
			: PIPELINES[store.preferences.pipelineKey] ?? PIPELINES[autoPipelineKey]
	);
	const hasSeedRecords = $derived(store.sources.some((s) => s.seed) || store.assets.some((a) => a.seed));
	const progress = $derived.by(() => {
		const steps = store.run?.steps ?? [];
		if (!steps.length) return 0;
		const done = steps.filter((s) => s.status === 'done').length;
		const runningStep = steps.find((s) => s.status === 'running') ? 0.4 : 0;
		return Math.min(100, Math.round(((done + runningStep) / steps.length) * 100));
	});

	const outputAssets = $derived.by(() => {
		if (store.run?.output?.assetIds?.length) {
			return store.run.output.assetIds
				.map((id) => store.assets.find((a) => a.id === id))
				.filter((a): a is Asset => Boolean(a));
		}
		return store.assets.filter((a) => !a.seed).slice(0, 12);
	});
	const sortedHooks = $derived([...store.hooks].sort((a, b) => b.score - a.score));
	const approvedAssets = $derived(store.assets.filter((a) => a.status === 'approved'));
	const connectedPlatforms = $derived(store.platforms.filter((p) => p.connected));
	const k = $derived(kpiSummary());
	const statusCounts = $derived(
		['approved', 'qc_pending', 'rendered', 'rejected'].map((s) => ({ status: s, count: store.assets.filter((a) => a.status === s).length }))
	);
	const maxCount = $derived(Math.max(1, ...statusCounts.map((s) => s.count)));

	async function addUrlSource(e: SubmitEvent) {
		e.preventDefault();
		sourceError = '';
		sourceNotice = '';
		const value = urlInput.trim();
		if (!/^https?:\/\/\S+\.\S+/.test(value)) {
			sourceError = 'Enter a full link that starts with https:// and includes a domain. Example: https://example.com/talk/ai-future';
			notify('error', 'Link not added', 'Enter a full link that starts with https:// and includes a domain.');
			return;
		}
		addSource({ title: value, type: 'url', platform: urlPlatform, rights: urlRights, url: value, kind: 'link', duration: '—' });
		sourceNotice = `Link added with rights "${urlRights.replace('_', ' ')}". ${urlRights === 'cleared' ? 'It is ready for the pipeline.' : 'Change its rights to "cleared" before production.'}`;
		notify('success', 'Link added', `${urlRights === 'cleared' ? 'Ready for the pipeline.' : 'Set rights to cleared before production.'}`);
		urlInput = '';
	}

	async function onUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		sourceError = '';
		sourceNotice = '';
		uploadBusy = true;
		try {
			const probed = await probeUpload(file);
			const source = addSource({
				title: `Uploaded: ${file.name}`,
				type: uploadRights === 'licensed' ? 'licensed' : 'upload',
				platform: uploadRights === 'licensed' ? 'Library' : 'Upload',
				rights: uploadRights === 'licensed' ? 'cleared' : uploadRights,
				kind: probed.kind,
				fileName: file.name,
				mime: file.type,
				sizeBytes: file.size,
				width: probed.width,
				height: probed.height,
				durationSec: probed.durationSec,
				duration: probed.duration,
				transcriptText: probed.transcriptText,
				peaks: probed.peaks
			});
			await putBlob(source.id, file);
			source.blobId = source.id;
			if (probed.posterBlob) {
				const posterId = `${source.id}:poster`;
				await putBlob(posterId, probed.posterBlob);
				source.posterBlobId = posterId;
			}
			persist();
			sourceNotice = `Added ${file.name} (${describeSource(source)}). Rights basis: ${uploadRights === 'licensed' ? 'licensed library (cleared)' : uploadRights.replace('_', ' ')}.${probed.warnings.length ? ` ${probed.warnings.join(' ')}` : ''}`;
			notify('success', 'File added', `${file.name} is now in the source library.`);
		} catch (err) {
			sourceError = err instanceof Error ? err.message : 'The file could not be read.';
			notify('error', 'Upload failed', sourceError);
		} finally {
			uploadBusy = false;
			input.value = '';
		}
	}

	async function removeSourceRow(id: string) {
		await removeSource(id);
		sourceNotice = 'Source removed from the library.';
		notify('info', 'Source removed', 'The source was removed from the library.');
	}

	function startTranscriptEdit(s: Source) {
		transcriptEditId = s.id;
		transcriptDraft = s.transcriptText ?? '';
	}

	function saveTranscript(id: string) {
		updateSourceTranscript(id, transcriptDraft);
		transcriptEditId = '';
		sourceNotice = 'Transcript saved. The pipeline will use this text for hook detection.';
		notify('success', 'Transcript saved', 'Hooks and research will use this text in the next run.');
	}

	function clearSamples() {
		dropSeedWorkspace();
		sourceNotice = 'Sample records removed. The workspace now holds only your own data.';
		notify('info', 'Sample records removed', 'The workspace now holds only your own data.');
	}

	function useExampleBrief(text: string) {
		updatePreferences({ brief: text, title: text.split(/[.!?]/)[0].slice(0, 62) });
	}

	async function startRun() {
		if (isRunning) return;
		runError = '';
		outputNotice = '';
		notify('info', 'Production started', `${activePipeline.name} is running. Keep this tab open while it renders.`);
		const result = await runProduction();
		if (!result.ok) {
			runError = result.error ?? 'The pipeline stopped. Read the message and try again.';
			notify('error', 'Production stopped', runError, { sticky: true });
			await tick();
			document.getElementById('run')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			return;
		}
		const fileCount = store.run?.output?.assetIds?.length ?? 0;
		notify('success', 'Production complete', `${fileCount} file(s) are ready to preview and download.`, {
			action: { label: 'View outputs', href: '#outputs' }
		});
		await tick();
		document.getElementById('outputs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	async function downloadAsset(asset: Asset) {
		outputNotice = '';
		const ok = await downloadAssetFile(asset);
		if (!ok) {
			outputNotice = `The file data for ${asset.name} is not in this browser. Run the pipeline again to rebuild it.`;
			notify('error', 'Download failed', `The file data for ${asset.name} is not in this browser. Run the pipeline again to rebuild it.`);
		} else {
			notify('success', 'Download started', asset.downloadName || asset.name);
		}
	}

	async function downloadZip() {
		if (zipBusy) return;
		zipBusy = true;
		outputNotice = '';
				try {
			const file = await exportCampaignZip(store.run?.output?.campaignId, store.run?.output?.assetIds);
			outputNotice = `Downloaded ${file} with every output file, manifest, rights summary and source list.`;
			notify('success', 'ZIP package ready', `${file} was downloaded.`);
		} catch (err) {
			outputNotice = err instanceof Error ? err.message : 'The ZIP package could not be created.';
			notify('error', 'ZIP package failed', outputNotice);
		} finally {
			zipBusy = false;
		}
	}

	async function approveAll() {
		for (const asset of outputAssets) {
			if (asset.status !== 'approved') setAssetStatus(asset.id, 'approved');
		}
		outputNotice = `Approved ${outputAssets.length} output file(s).`;
		notify('success', 'Outputs approved', `${outputAssets.length} output file(s) are cleared for export.`);
	}

	function changeAssetStatus(asset: Asset, status: Asset['status']) {
		setAssetStatus(asset.id, status);
		const label = status === 'approved' ? 'approved' : status === 'rejected' ? 'revoked' : 'restored';
		notify(status === 'rejected' ? 'warning' : 'success', `Asset ${label}`, asset.downloadName || asset.name);
	}

	function togglePlatformNotice(id: string) {
		const platform = store.platforms.find((p) => p.id === id);
		if (!platform) return;
		togglePlatform(id);
		const next = store.platforms.find((p) => p.id === id);
		notify(next?.connected ? 'success' : 'info', `${platform.name} ${next?.connected ? 'connected' : 'disconnected'}`, next?.connected ? 'Auto-publish and scheduling can use this platform.' : 'Scheduling will skip this platform.');
	}

	function approveQueuedPost(id: string) {
		const post = store.posts.find((p) => p.id === id);
		approvePost(id);
		notify('success', 'Post approved', post ? `${post.asset} → ${post.platform} is now scheduled.` : 'The post is now scheduled.');
	}

	function removeQueuedPost(id: string) {
		const post = store.posts.find((p) => p.id === id);
		removePost(id);
		notify('info', 'Post removed', post ? `${post.asset} was removed from the queue.` : 'The post was removed from the queue.');
	}

	function submitHook(e: SubmitEvent) {
		e.preventDefault();
		if (hookCandidate.trim().length < 8) {
			hookNotice = 'Write a hook of at least 8 characters.';
			notify('warning', 'Hook too short', 'Write a hook of at least 8 characters.');
			return;
		}
		addHook(hookCandidate, hookSource || store.sources[0]?.id || 'brief', '--:--');
		hookNotice = 'Hook added and scored.';
		notify('success', 'Hook added', 'The hook is scored and ranked with your other candidates.');
		hookCandidate = '';
	}

	function schedule(e: SubmitEvent) {
		e.preventDefault();
		pubNotice = '';
		const asset = store.assets.find((a) => a.id === pubAssetId) ?? approvedAssets[0];
		const plat = store.platforms.find((p) => p.id === pubPlatform && p.connected) ?? connectedPlatforms[0];
		if (!asset) {
			pubNotice = 'Approve or render an asset first, then schedule it here.';
			notify('warning', 'No approved asset', pubNotice);
			return;
		}
		if (!plat) {
			pubNotice = 'Connect a platform first.';
			notify('warning', 'No connected platform', pubNotice);
			return;
		}
		const post = schedulePost(asset.id, plat.name, pubWhen.replace('T', ' '));
		pubNotice = `Queued "${asset.name}" for ${plat.name}: ${post.status.replace('_', ' ')}.`;
		notify('success', 'Post queued', `${asset.name} → ${plat.name} (${post.status.replace('_', ' ')}).`);
	}

	async function downloadPostKit(postId: string) {
		const post = store.posts.find((p) => p.id === postId);
		if (!post) return;
		const asset = store.assets.find((a) => a.id === post.assetId);
		const campaign = store.campaigns.find((c) => c.id === asset?.campaignId) ?? store.campaigns[0];
		const kit = `E-WIN publish kit\n=================\nAsset: ${post.asset}\nPlatform: ${post.platform}\nScheduled: ${post.when}\nStatus: ${post.status}\nCampaign: ${campaign?.name ?? 'n/a'}\nFranchise: ${campaign?.franchise ?? 'n/a'}\nHook: ${asset?.hook ?? 'n/a'}\nCTA: ${store.preferences.cta}\nRights: ${asset?.status === 'approved' ? 'cleared for export' : 'pending approval'}\n\nAttach the media file separately from section 04.\n`;
		downloadBlob(new Blob([kit], { type: 'text/plain' }), `${post.asset.replace(/\.[^.]+$/, '')}-publish-kit.txt`);
		notify('success', 'Publish kit downloaded', post.platform);
	}

	const maxSectionLabel: Record<string, string> = {
		approved: 'Approved',
		qc_pending: 'Waiting for review',
		rendered: 'Rendered',
		rejected: 'Rejected'
	};
	function createNewCampaign() {
		const newCampaign = createCampaign({
			name: 'New Campaign',
			brief: 'Turn trending AI skills into short explainer videos for young professionals.',
			audience: store.preferences.audience,
			franchise: store.preferences.franchise
		});
		outputNotice = `Created campaign "${newCampaign.name}" (ID: ${newCampaign.id}).`;
		notify('success', 'Campaign created', `"${newCampaign.name}" is ready in Production settings.`);
	}
</script>

<div class="mb-5 flex flex-wrap items-start justify-between gap-3">
	<div>
		<div class="text-xs uppercase tracking-widest text-[var(--color-muted)]">Single dashboard</div>
		<h1 class="font-display text-2xl sm:text-3xl font-bold mt-1">Production workflow</h1>
		<p class="text-sm text-[var(--color-muted)] mt-1">Sources → settings → run → download. Follow the sections from top to bottom.</p>
	</div>
	<button
		type="button"
		class="p-2 rounded-lg glass hover:bg-white/10 transition-colors shrink-0 text-gray-300"
		aria-label={lightMode ? 'Switch to dark theme' : 'Switch to light theme'}
		title={lightMode ? 'Switch to dark theme' : 'Switch to light theme'}
		aria-pressed={lightMode}
		onclick={toggleTheme}
	>
		{#if lightMode}
			<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
			</svg>
		{:else}
			<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<circle cx="12" cy="12" r="4" />
				<path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
			</svg>
		{/if}
	</button>
</div>

<div class="mb-5 flex flex-wrap items-center justify-between gap-2">
	<nav class="flex flex-wrap gap-1.5" aria-label="Workflow sections">
		{#each sections as sec}
			<a href="#{sec.id}" class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10"><span class="font-mono text-[#36D65C] mr-1">{sec.n}</span>{sec.label}</a>
		{/each}
	</nav>
	<div class="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
		<select bind:value={store.preferences.pipelineKey} class="w-full sm:w-auto sm:max-w-[420px] min-w-0 rounded-lg border border-[var(--color-line)] px-3 py-2 bg-white/5 text-sm" aria-label="Select pipeline">
			<option value="auto">Auto</option>
			{#each pipelineChoices as choice}
				<option value={choice.value}>{choice.label} {pipelineEmoji[choice.value] ?? ''}</option>
			{/each}
		</select>
		<button type="button" onclick={createNewCampaign} class="px-3 py-2 rounded-lg glass hover:bg-white/10 text-xs" aria-label="Create new campaign">Create campaign</button>
	</div>
</div>

{#if store.run?.status === 'running'}
	<div class="sticky top-0 lg:top-[73px] z-10 mb-5 px-4 py-3 rounded-xl bg-[#07110C]/90 border border-[#36D65C]/40 backdrop-blur-xl">
		<div class="flex items-center justify-between gap-3 text-sm">
			<span class="flex items-center gap-2"><span class="h-2 w-2 rounded-full bg-[#36D65C] pulse-glow"></span>Running {store.run.pipelineName}</span>
			<span class="font-mono text-[#36D65C]" role="status" aria-live="polite">{progress}%</span>
		</div>
		<div class="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#0B8F45] to-[#36D65C] transition-all" style="width:{progress}%"></div></div>
	</div>
{/if}

<!-- 01 SOURCES -->
<section id="sources" class="scroll-mt-24 mb-12">
	<div class="flex flex-wrap items-end justify-between gap-3 mb-4">
		<div>
			<div class="text-xs font-mono text-[#36D65C]">SECTION 01</div>
			<h2 class="font-display text-xl sm:text-2xl font-bold">Source library</h2>
			<p class="text-sm text-[var(--color-muted)] mt-1">Add the media or links you have the right to use. Tick the sources you want this production to use.</p>
		</div>
		<div class="flex items-center gap-2 text-xs text-[var(--color-muted)]">
			<span>{store.sources.length} sources</span>
			<span>·</span>
			<span class="text-[#36D65C]">{clearedCount} cleared &amp; selected</span>
			{#if blockedCount > 0}<span>·</span><span class="text-yellow-300">{blockedCount} blocked by rights</span>{/if}
			{#if hasSeedRecords}
				<button onclick={clearSamples} class="ml-2 px-3 py-1.5 rounded-lg glass hover:bg-white/10 text-xs">Remove sample records</button>
			{/if}
		</div>
	</div>

	<Toolkit title="Source library guide" summary="What each source type, rights status and example input means">
		<div class="grid md:grid-cols-2 gap-4">
			<div>
				<div class="font-medium text-[#EAF5EE]">Source types</div>
				<ul class="mt-2 space-y-1.5 list-disc pl-4">
					<li><strong class="text-[#EAF5EE]">Upload file</strong> — your own video, audio, image, transcript or caption file. We read real duration, size, a poster frame, waveform peaks and text.</li>
					<li><strong class="text-[#EAF5EE]">Permitted link</strong> — a public URL you are allowed to reference (for example a talk page or article). A link gives the pipeline its title and any transcript you add.</li>
					<li><strong class="text-[#EAF5EE]">Licensed library file</strong> — a file from a library you have licensed. Choose "Licensed library" as the rights basis when you upload.</li>
				</ul>
			</div>
			<div>
				<div class="font-medium text-[#EAF5EE]">Rights status options</div>
				<ul class="mt-2 space-y-1.5 list-disc pl-4">
					<li><strong class="text-[#36D65C]">cleared</strong> — you own it or have written permission. Only cleared sources enter production.</li>
					<li><strong class="text-yellow-300">pending_review</strong> — you still need to confirm permission. It stays blocked until you change it.</li>
					<li><strong class="text-red-300">restricted</strong> — the licence does not allow this use. Do not use it.</li>
					<li><strong>unknown</strong> — no rights information. Treat it as blocked.</li>
					<li><strong class="text-orange-200">expired</strong> — permission has run out. Blocked.</li>
				</ul>
			</div>
		</div>
		<div class="pt-2 border-t border-[var(--color-line)]/60">
			<div class="font-medium text-[#EAF5EE]">Example inputs</div>
			<ul class="mt-2 space-y-1 list-disc pl-4">
				<li>Upload: <code>career-skills-interview.mp4</code>, rights = <code>cleared</code> → duration, size and poster frame are read automatically.</li>
				<li>Upload: <code>episode-notes.srt</code> → the clean transcript text is attached as a document source for hook detection.</li>
				<li>Link: <code>https://example.com/talk/ai-future</code>, platform = YouTube, rights = <code>pending_review</code>. Change it to <code>cleared</code> only when you have permission.</li>
				<li>Optional transcript: open a source with "Transcript" and paste what is said. Hooks come from this real text.</li>
			</ul>
			<p class="mt-2">Files stay in this browser (IndexedDB). Sample sources are removed automatically when you add your first real source.</p>
		</div>
	</Toolkit>

	{#if sourceNotice}
		<div role="status" class="mt-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{sourceNotice}</div>
	{/if}
	{#if sourceError}
		<div role="alert" class="mt-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{sourceError}</div>
	{/if}

	<div class="mt-4 grid lg:grid-cols-2 gap-4">
		<form class="glass rounded-2xl p-4 sm:p-5" onsubmit={addUrlSource}>
			<h3 class="font-display font-semibold mb-3">Add a permitted link</h3>
			<div class="grid sm:grid-cols-[1fr_auto_auto] gap-2 items-end">
				<div>
					<label for="src-url" class="text-xs text-[var(--color-muted)] mb-1 block">Link URL</label>
					<input id="src-url" bind:value={urlInput} placeholder="https://example.com/talk/ai-future" class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)]" />
				</div>
				<div>
					<label for="src-platform" class="text-xs text-[var(--color-muted)] mb-1 block">Platform</label>
					<select id="src-platform" bind:value={urlPlatform} class="px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
						<option>YouTube</option><option>TikTok</option><option>Instagram</option><option>X</option><option>Web</option><option>Podcast</option>
					</select>
				</div>
				<div>
					<label for="src-url-rights" class="text-xs text-[var(--color-muted)] mb-1 block">Rights</label>
					<select id="src-url-rights" bind:value={urlRights} class="px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
						{#each rightsOptions as r}<option value={r}>{r.replace('_', ' ')}</option>{/each}
					</select>
				</div>
			</div>
			<button type="submit" class="mt-3 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Add link</button>
		</form>

		<div class="glass rounded-2xl p-4 sm:p-5">
			<h3 class="font-display font-semibold mb-3">Upload owned or licensed media</h3>
			<div class="grid grid-cols-1 gap-3">
				<div>
					<label for="src-file" class="text-xs text-[var(--color-muted)] mb-1 block">Video, audio, image, transcript or .srt/.vtt file</label>
					<input id="src-file" type="file" accept="video/*,audio/*,image/*,.txt,.md,.srt,.vtt,.json" onchange={onUpload} disabled={uploadBusy} class="w-full text-sm text-[var(--color-muted)] file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-[#0B8F45]/30 file:text-[#36D65C] file:text-sm" />
				</div>
				<div>
					<label for="src-upload-rights" class="text-xs text-[var(--color-muted)] mb-1 block">Rights basis</label>
					<select id="src-upload-rights" bind:value={uploadRights} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
						<option value="cleared">I own it / I have a licence (cleared)</option>
						<option value="pending_review">I need to confirm permission</option>
						<option value="licensed">Licensed library file</option>
						<option value="restricted">Restricted — do not use</option>
					</select>
				</div>
			</div>
			<p class="text-xs text-[var(--color-muted)] mt-2">
				{uploadBusy ? 'Reading file metadata, poster frame and waveform…' : 'The file stays on this device. The pipeline uses its real frame, waveform and text.'}
			</p>
		</div>
	</div>

	<div class="mt-4 glass rounded-2xl overflow-hidden">
		<div class="hidden md:block overflow-x-auto">
			<table class="w-full text-sm min-w-[680px]">
				<thead class="bg-white/5 text-[var(--color-muted)] text-xs">
					<tr>
						<th class="text-left px-4 py-3 font-medium w-10">Use</th>
						<th class="text-left px-4 py-3 font-medium">Source</th>
						<th class="text-left px-4 py-3 font-medium">Details</th>
						<th class="text-left px-4 py-3 font-medium">Rights</th>
						<th class="text-right px-4 py-3 font-medium">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each store.sources as s (s.id)}
						<tr class="border-t border-[var(--color-line)] hover:bg-white/5 align-top">
							<td class="px-4 py-3">
								<input
									type="checkbox"
									aria-label="Use source {s.title}"
									checked={store.preferences.selectedSourceIds.includes(s.id)}
									onchange={(e) => toggleSourceSelection(s.id, e.currentTarget.checked)}
									class="mt-1 accent-[#36D65C] h-4 w-4"
								/>
							</td>
							<td class="px-4 py-3 max-w-[300px]">
								<div class="flex items-start gap-3">
									{#if (s.kind === 'image' && s.blobId) || s.posterBlobId}
										<div class="h-14 w-10 shrink-0 rounded-lg overflow-hidden border border-[var(--color-line)] bg-[#07110C]">
											<MediaPreview blobId={s.kind === 'image' ? s.blobId : s.posterBlobId} type="image" label={s.title} />
										</div>
									{/if}
									<div class="min-w-0">
										<div class="font-medium break-words">{s.title}</div>
										<div class="text-xs text-[var(--color-muted)] mt-1">{s.type === 'url' ? 'Link' : s.type === 'licensed' ? 'Licensed' : 'Upload'} · {s.platform}{s.seed ? ' · sample' : ''}</div>
									</div>
								</div>
							</td>
							<td class="px-4 py-3 text-xs text-[var(--color-muted)]">
								<div>{describeSource(s)}</div>
								{#if s.transcriptText}
									<div class="mt-1 text-[#36D65C]">Transcript: {s.transcriptText.slice(0, 90)}{s.transcriptText.length > 90 ? '…' : ''}</div>
								{/if}
								{#if transcriptEditId === s.id}
									<div class="mt-2">
										<label for={'transcript-' + s.id} class="sr-only">Transcript text for {s.title}</label>
										<textarea id={'transcript-' + s.id} rows="4" bind:value={transcriptDraft} placeholder="Paste what is said in the source, or the text of the page." class="w-full min-w-[240px] px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs text-[#EAF5EE] placeholder:text-[var(--color-muted)]"></textarea>
										<div class="flex gap-2 mt-1.5">
											<button type="button" onclick={() => saveTranscript(s.id)} class="px-2.5 py-1 rounded-lg bg-[#0B8F45]/40 border border-[#36D65C]/40 text-[#36D65C] text-xs">Save transcript</button>
											<button type="button" onclick={() => (transcriptEditId = '')} class="px-2.5 py-1 rounded-lg glass text-xs">Cancel</button>
										</div>
									</div>
								{/if}
							</td>
							<td class="px-4 py-3">
								<label class="sr-only" for={'rights-' + s.id}>Rights status for {s.title}</label>
								<select
									id={'rights-' + s.id}
									value={s.rights}
									onchange={(e) => setSourceRights(s.id, e.currentTarget.value as Source['rights'])}
									class="text-xs px-2 py-1.5 rounded-lg border {rightsColor[s.rights]} bg-[#07110C]"
								>
									{#each rightsOptions as r}<option value={r}>{r.replace('_', ' ')}</option>{/each}
								</select>
							</td>
							<td class="px-4 py-3 text-right whitespace-nowrap">
								<button type="button" onclick={() => startTranscriptEdit(s)} class="text-xs text-[#36D65C] hover:underline px-1.5">{s.transcriptText ? 'Edit transcript' : 'Add transcript'}</button>
								<button type="button" onclick={() => removeSourceRow(s.id)} class="text-xs text-red-300 hover:underline px-1.5">Remove</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="md:hidden p-3 space-y-3">
			{#each store.sources as s (s.id)}
				<article class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)] space-y-2.5">
					<div class="flex items-start gap-3">
						<input
							type="checkbox"
							aria-label="Use source {s.title}"
							checked={store.preferences.selectedSourceIds.includes(s.id)}
							onchange={(e) => toggleSourceSelection(s.id, e.currentTarget.checked)}
							class="mt-1 accent-[#36D65C] h-5 w-5 shrink-0"
						/>
						<div class="min-w-0 flex-1">
							<div class="font-medium text-sm break-words">{s.title}</div>
							<div class="text-xs text-[var(--color-muted)] mt-0.5">{s.type === 'url' ? 'Link' : s.type === 'licensed' ? 'Licensed' : 'Upload'} · {s.platform}{s.seed ? ' · sample' : ''}</div>
						</div>
						{#if (s.kind === 'image' && s.blobId) || s.posterBlobId}
							<div class="h-12 w-9 shrink-0 rounded-lg overflow-hidden border border-[var(--color-line)] bg-[#07110C]">
								<MediaPreview blobId={s.kind === 'image' ? s.blobId : s.posterBlobId} type="image" label={s.title} />
							</div>
						{/if}
					</div>
					<div class="text-xs text-[var(--color-muted)] break-words">
						{describeSource(s)}
						{#if s.transcriptText}
							<div class="mt-1 text-[#36D65C]">Transcript: {s.transcriptText.slice(0, 90)}{s.transcriptText.length > 90 ? '…' : ''}</div>
						{/if}
					</div>
					{#if transcriptEditId === s.id}
						<div>
							<label for={'m-transcript-' + s.id} class="sr-only">Transcript text for {s.title}</label>
							<textarea id={'m-transcript-' + s.id} rows="4" bind:value={transcriptDraft} placeholder="Paste what is said in the source, or the text of the page." class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs text-[#EAF5EE] placeholder:text-[var(--color-muted)]"></textarea>
							<div class="flex gap-2 mt-1.5">
								<button type="button" onclick={() => saveTranscript(s.id)} class="px-2.5 py-1.5 rounded-lg bg-[#0B8F45]/40 border border-[#36D65C]/40 text-[#36D65C] text-xs">Save transcript</button>
								<button type="button" onclick={() => (transcriptEditId = '')} class="px-2.5 py-1.5 rounded-lg glass text-xs">Cancel</button>
							</div>
						</div>
					{/if}
					<div class="flex flex-wrap items-end gap-2">
						<div class="flex-1 min-w-[140px]">
							<label class="sr-only" for={'m-rights-' + s.id}>Rights status for {s.title}</label>
							<select
								id={'m-rights-' + s.id}
								value={s.rights}
								onchange={(e) => setSourceRights(s.id, e.currentTarget.value as Source['rights'])}
								class="w-full text-xs px-2 py-1.5 rounded-lg border {rightsColor[s.rights]} bg-[#07110C]"
							>
								{#each rightsOptions as r}<option value={r}>{r.replace('_', ' ')}</option>{/each}
							</select>
						</div>
						<button type="button" onclick={() => startTranscriptEdit(s)} class="text-xs text-[#36D65C] hover:underline px-1.5 py-1.5">{s.transcriptText ? 'Edit transcript' : 'Add transcript'}</button>
						<button type="button" onclick={() => removeSourceRow(s.id)} class="text-xs text-red-300 hover:underline px-1.5 py-1.5">Remove</button>
					</div>
				</article>
			{/each}
		</div>
		{#if store.sources.length === 0}
			<div class="p-6 text-center text-sm text-[var(--color-muted)]">No sources yet. Upload a file or add a link above.</div>
		{/if}
	</div>
</section>

<!-- 02 SETTINGS -->
<section id="settings" class="scroll-mt-24 mb-12">
	<div class="mb-4">
		<div class="text-xs font-mono text-[#36D65C]">SECTION 02</div>
		<h2 class="font-display text-xl sm:text-2xl font-bold">Production settings</h2>
		<p class="text-sm text-[var(--color-muted)] mt-1">Choose what to make. Each dropdown is a preference the pipeline reads automatically.</p>
	</div>

	<Toolkit title="Settings guide" summary="Every dropdown explained, with example inputs" open={false}>
		<div class="grid md:grid-cols-2 gap-4">
			<div class="space-y-2">
				<p><strong class="text-[#EAF5EE]">Campaign title</strong> — optional. Used in filenames. Example: <code>AI Skills for Graduates — Launch</code>.</p>
				<p><strong class="text-[#EAF5EE]">Brief</strong> — what the content should say, who it is for and what action you want. Write 1–3 sentences. Example: <em>"Explain student budgeting in three quick tips for first-year students."</em></p>
				<p><strong class="text-[#EAF5EE]">Objective</strong> — the shape of the result: short-form video campaign, long-form explainer, multi-source editorial, audio-to-content or repackaging from a master. This also helps Auto choose a pipeline.</p>
				<p><strong class="text-[#EAF5EE]">Pipeline</strong> — Auto picks the best route from your sources. Pick A–G to force a route: A topic→campaign, B link/upload→assets, C multi-source editorial, D batch variations, E audio-to-content, F film editorial, G repackaging.</p>
				<p><strong class="text-[#EAF5EE]">Franchise / audience</strong> — the E-WIN series label and who the post is for. Example: franchise "Money Matters", audience "Students".</p>
			</div>
			<div class="space-y-2">
				<p><strong class="text-[#EAF5EE]">Brand profile</strong> — which brand name appears on the output and in the copy.</p>
				<p><strong class="text-[#EAF5EE]">Visual family</strong> — the look: cinematic, newsroom, explainer, typography and more. It labels the style and sets the layout tone.</p>
				<p><strong class="text-[#EAF5EE]">Brand presence</strong> — subtle editorial (light branding), balanced brand (clear label), or campaign prominent (strong label and CTA).</p>
				<p><strong class="text-[#EAF5EE]">Aspect ratio</strong> — 9:16 for Reels/Shorts/TikTok, 1:1 for feed posts, 16:9 for YouTube and slides.</p>
				<p><strong class="text-[#EAF5EE]">Duration</strong> — length of each recorded video (6, 10, 15 or 20 seconds). Recording takes about this long per variant because it captures in real time.</p>
				<p><strong class="text-[#EAF5EE]">Variants</strong> — 1 to 3 versions with different hooks, palettes and ratios. Use 2 for an A/B style set.</p>
				<p><strong class="text-[#EAF5EE]">Hooks</strong> — how many ranked hook lines to keep from the brief and transcripts.</p>
				<p><strong class="text-[#EAF5EE]">CTA / destination</strong> — the action line on the video and the E-WIN destination in the copy. Example CTA: "Learn more at ewinproject.org".</p>
				<p><strong class="text-[#EAF5EE]">Auto-approve</strong> — on: passed outputs become approved. Off: outputs wait in review in section 04.</p>
				<p><strong class="text-[#EAF5EE]">Auto-publish</strong> — on: after a passed run, the primary asset is queued for a connected platform, but only when Administration → Quotas &amp; policies allows external publishing. Otherwise it is skipped with a note.</p>
			</div>
		</div>
	</Toolkit>

	<div class="mt-4 glass-strong rounded-2xl p-4 sm:p-6 space-y-5">
		<div class="grid lg:grid-cols-2 gap-4">
			<div>
				<label for="pref-title" class="text-xs text-[var(--color-muted)] mb-1 block">Campaign title <span class="opacity-70">(optional)</span></label>
				<input id="pref-title" bind:value={store.preferences.title} onchange={() => persist()} placeholder="e.g. AI Skills for Graduates — Launch" class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)]" />
			</div>
			<div class="flex flex-wrap items-end gap-2">
				<div class="flex-1 min-w-[180px]">
					<div class="text-xs text-[var(--color-muted)] mb-1">Example titles — click to use</div>
					<div class="flex flex-wrap gap-1.5">
						{#each ['AI Skills for Graduates', 'Budgeting for Students', 'Future Watch: AI at Work'] as t}
							<button type="button" onclick={() => updatePreferences({ title: t })} class="px-2.5 py-1 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs hover:border-[#36D65C]/50">{t}</button>
						{/each}
					</div>
				</div>
			</div>
		</div>

		<div>
			<label for="pref-brief" class="text-xs text-[var(--color-muted)] mb-1 block">Brief — topic, angle, audience and goal</label>
			<textarea id="pref-brief" rows="3" bind:value={store.preferences.brief} oninput={() => persist()} placeholder="Example: Turn trending AI skills into short explainer videos for young professionals." class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)] resize-y"></textarea>
			<div class="flex flex-wrap items-center gap-1.5 mt-2">
				<span class="text-xs text-[var(--color-muted)]">Examples:</span>
				{#each briefExamples as example, i}
					<button type="button" onclick={() => useExampleBrief(example)} class="px-2.5 py-1 rounded-lg bg-white/5 border border-[var(--color-line)] text-xs hover:border-[#36D65C]/50 text-left">Example {i + 1}</button>
				{/each}
			</div>
		</div>

		<div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
			<div>
				<label for="pref-objective" class="text-xs text-[var(--color-muted)] mb-1 block">Objective</label>
				<select id="pref-objective" bind:value={store.preferences.objective} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each objectivesList as o}<option>{o}</option>{/each}
				</select>
			</div>
			<div class="sm:col-span-1 xl:col-span-2">
				<label for="pref-pipeline" class="text-xs text-[var(--color-muted)] mb-1 block">Pipeline</label>
				<select id="pref-pipeline" bind:value={store.preferences.pipelineKey} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each pipelineChoices as c}<option value={c.value}>{c.label}</option>{/each}
				</select>
				<p class="text-xs text-[var(--color-muted)] mt-1.5">
					{#if store.preferences.pipelineKey === 'auto'}
						Auto will use <span class="text-[#36D65C]">{activePipeline.name}</span> based on your selected sources and objective.
					{:else}
						{pipelineChoices.find((c) => c.value === store.preferences.pipelineKey)?.label.split('—')[1] ?? ''}
					{/if}
				</p>
			</div>

			<div>
				<label for="pref-franchise" class="text-xs text-[var(--color-muted)] mb-1 block">Franchise / series</label>
				<select id="pref-franchise" bind:value={store.preferences.franchise} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each franchisesList as f}<option>{f}</option>{/each}
				</select>
			</div>
			<div>
				<label for="pref-audience" class="text-xs text-[var(--color-muted)] mb-1 block">Audience</label>
				<select id="pref-audience" bind:value={store.preferences.audience} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each audiencesList as a}<option>{a}</option>{/each}
				</select>
			</div>
			<div>
				<label for="pref-brand" class="text-xs text-[var(--color-muted)] mb-1 block">Brand profile</label>
				<select id="pref-brand" bind:value={store.preferences.brand} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each store.brands as b}<option>{b}</option>{/each}
				</select>
			</div>

			<div>
				<label for="pref-family" class="text-xs text-[var(--color-muted)] mb-1 block">Visual family</label>
				<select id="pref-family" bind:value={store.preferences.visualFamily} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each visualFamilies as f}<option>{f}</option>{/each}
				</select>
			</div>
			<div>
				<label for="pref-presence" class="text-xs text-[var(--color-muted)] mb-1 block">Brand presence</label>
				<select id="pref-presence" bind:value={store.preferences.brandLevel} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each brandPresenceOptions as b}<option value={b.value}>{b.label}</option>{/each}
				</select>
			</div>
			<div class="grid grid-cols-3 gap-2">
				<div>
					<label for="pref-ratio" class="text-xs text-[var(--color-muted)] mb-1 block">Ratio</label>
					<select id="pref-ratio" bind:value={store.preferences.ratio} onchange={() => persist()} class="w-full px-2 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
						{#each ratios as r}<option>{r}</option>{/each}
					</select>
				</div>
				<div>
					<label for="pref-duration" class="text-xs text-[var(--color-muted)] mb-1 block">Video length</label>
					<select id="pref-duration" value={store.preferences.durationSec} onchange={(e) => updatePreferences({ durationSec: Number(e.currentTarget.value) })} class="w-full px-2 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
						{#each durations as d}<option value={d}>{d}s</option>{/each}
					</select>
				</div>
				<div>
					<label for="pref-variants" class="text-xs text-[var(--color-muted)] mb-1 block">Variants</label>
					<select id="pref-variants" value={store.preferences.variants} onchange={(e) => updatePreferences({ variants: Number(e.currentTarget.value) })} class="w-full px-2 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
						<option value={1}>1</option><option value={2}>2</option><option value={3}>3</option>
					</select>
				</div>
			</div>

			<div>
				<label for="pref-cta" class="text-xs text-[var(--color-muted)] mb-1 block">Call to action (on the video and in copy)</label>
				<input id="pref-cta" bind:value={store.preferences.cta} onchange={() => persist()} list="cta-examples" placeholder="Learn more at ewinproject.org" class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)]" />
				<datalist id="cta-examples">{#each exampleCtas as c}<option value={c}></option>{/each}</datalist>
			</div>
			<div>
				<label for="pref-destination" class="text-xs text-[var(--color-muted)] mb-1 block">E-WIN destination in the copy</label>
				<input id="pref-destination" bind:value={store.preferences.destination} onchange={() => persist()} placeholder="e.g. E-WIN Opportunity Radar" class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)]" />
			</div>
			<div>
				<label for="pref-hooks" class="text-xs text-[var(--color-muted)] mb-1 block">Hooks to keep</label>
				<select id="pref-hooks" value={store.preferences.hookCount} onchange={(e) => updatePreferences({ hookCount: Number(e.currentTarget.value) })} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each [1, 2, 3, 4, 5] as n}<option value={n}>{n}</option>{/each}
				</select>
			</div>
			<div>
				<label for="pref-autonomy" class="text-xs text-[var(--color-muted)] mb-1 block">Autonomy level</label>
				<select id="pref-autonomy" bind:value={store.preferences.autonomy} onchange={() => persist()} class="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					{#each autonomyList as a}<option>{a}</option>{/each}
				</select>
			</div>
		</div>

		<div class="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
			<label class="flex items-start gap-2.5 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="checkbox" bind:checked={store.preferences.captions} onchange={() => persist()} class="mt-0.5 accent-[#36D65C] h-4 w-4" />
				<span><span class="text-sm block">Burn captions on video</span><span class="text-xs text-[var(--color-muted)]">Shows hook and angle lines over the video.</span></span>
			</label>
			<label class="flex items-start gap-2.5 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="checkbox" bind:checked={store.preferences.brandsIdentifier} onchange={() => persist()} class="mt-0.5 accent-[#36D65C] h-4 w-4" />
				<span><span class="text-sm block">Show brand identifier</span><span class="text-xs text-[var(--color-muted)]">EW badge, brand name and franchise label.</span></span>
			</label>
			<label class="flex items-start gap-2.5 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="checkbox" bind:checked={store.preferences.autoApprove} onchange={() => persist()} class="mt-0.5 accent-[#36D65C] h-4 w-4" />
				<span><span class="text-sm block">Auto-approve passed outputs</span><span class="text-xs text-[var(--color-muted)]">Ready to download as soon as QC passes.</span></span>
			</label>
			<label class="flex items-start gap-2.5 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] cursor-pointer">
				<input type="checkbox" bind:checked={store.preferences.autoPublish} onchange={() => persist()} class="mt-0.5 accent-[#36D65C] h-4 w-4" />
				<span><span class="text-sm block">Auto-queue for publishing</span><span class="text-xs text-[var(--color-muted)]">Needs external publishing enabled in Administration.</span></span>
			</label>
		</div>
	</div>
	<PosterPreview />

</section>

<!-- 03 RUN -->
<section id="run" class="scroll-mt-24 mb-12">
	<div class="mb-4">
		<div class="text-xs font-mono text-[#36D65C]">SECTION 03</div>
		<h2 class="font-display text-xl sm:text-2xl font-bold">Run the automated pipeline</h2>
		<p class="text-sm text-[var(--color-muted)] mt-1">One click runs every step in order: rights gate, research, hooks, rendering, captions, quality checks and packaging.</p>
	</div>

	<div class="glass-strong rounded-2xl p-4 sm:p-6">
		<div class="grid md:grid-cols-2 xl:grid-cols-4 gap-3 mb-5 text-sm">
			<div class="p-3 rounded-xl bg-white/5 border {briefOk ? 'border-[#36D65C]/30' : 'border-yellow-500/30'}">
				<div class="text-xs text-[var(--color-muted)]">Brief</div>
				<div class="mt-1 {briefOk ? 'text-[#36D65C]' : 'text-yellow-300'}">{briefOk ? 'Ready · ' + store.preferences.brief.trim().length + ' characters' : 'Add at least 8 characters in section 02'}</div>
			</div>
			<div class="p-3 rounded-xl bg-white/5 border {clearedCount > 0 ? 'border-[#36D65C]/30' : 'border-yellow-500/30'}">
				<div class="text-xs text-[var(--color-muted)]">Rights gate</div>
				<div class="mt-1 {clearedCount > 0 ? 'text-[#36D65C]' : 'text-yellow-300'}">{clearedCount > 0 ? `${clearedCount} cleared source(s) selected` : 'Set a selected source to cleared in section 01'}{blockedCount > 0 ? ` · ${blockedCount} blocked` : ''}</div>
			</div>
			<div class="p-3 rounded-xl bg-white/5 border {quotaOk ? 'border-[#36D65C]/30' : 'border-red-500/30'}">
				<div class="text-xs text-[var(--color-muted)]">Credits</div>
				<div class="mt-1 {quotaOk ? 'text-[#36D65C]' : 'text-red-300'}">{Math.max(0, store.quota.limit - store.quota.used).toLocaleString()} remaining of {store.quota.limit.toLocaleString()}</div>
			</div>
			<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
				<div class="text-xs text-[var(--color-muted)]">Result shape</div>
				<div class="mt-1 text-[#EAF5EE]">{store.preferences.variants} variant(s) · {store.preferences.ratio} · {store.preferences.durationSec}s</div>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<button type="button" onclick={startRun} disabled={isRunning} class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm shadow-lg shadow-green-500/20 disabled:opacity-60">
				{isRunning ? 'Pipeline running…' : store.run?.status === 'complete' ? 'Run pipeline again' : 'Run automated production'}
			</button>
			<span class="text-xs text-[var(--color-muted)]">
				Uses <span class="text-[#36D65C]">{activePipeline.name}</span>. Video recording runs in real time ({store.preferences.durationSec}s per variant).
			</span>
		</div>

		{#if store.run?.error || runError}
			<div role="alert" class="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
				<strong class="block mb-1">Why the run stopped</strong>
				{store.run?.error ?? runError}
				<p class="mt-2 text-xs text-red-200/80">Common fixes: set a selected source's rights to "cleared" in section 01, write a longer brief in section 02, or raise the credit limit in Administration → Quotas &amp; policies.</p>
			</div>
		{/if}

		{#if store.run}
			<div class="mt-6">
				<div class="flex flex-wrap items-center justify-between gap-2 mb-3">
					<div>
						<div class="text-xs text-[var(--color-muted)]">Run {store.run.id} · started {store.run.started}</div>
						<div class="font-display font-semibold">{store.run.pipelineName}</div>
					</div>
					<span class="text-xs px-2.5 py-1 rounded-full border {store.run.status === 'complete' ? 'text-[#36D65C] border-[#36D65C]/40 bg-[#0B8F45]/20' : store.run.status === 'failed' ? 'text-red-300 border-red-500/40 bg-red-500/10' : 'text-yellow-300 border-yellow-500/40 bg-yellow-500/10'}">
						{store.run.status}
					</span>
				</div>
				<div class="h-2 rounded-full bg-white/10 overflow-hidden mb-4">
					<div class="h-full bg-gradient-to-r from-[#0B8F45] to-[#36D65C] transition-all" style="width:{progress}%"></div>
				</div>
				<ol class="space-y-2">
					{#each store.run.steps as step (step.key)}
						<li class="flex items-start gap-3 px-3.5 py-2.5 rounded-xl border {step.status === 'running' ? 'border-[#36D65C]/50 bg-[#0B8F45]/10' : step.status === 'done' ? 'border-[var(--color-line)] bg-white/5' : step.status === 'failed' ? 'border-red-500/40 bg-red-500/5' : 'border-[var(--color-line)] bg-transparent'}">
							<span class="w-5 text-center shrink-0 mt-0.5 font-mono text-xs {step.status === 'done' ? 'text-[#36D65C]' : step.status === 'failed' ? 'text-red-300' : step.status === 'running' ? 'text-yellow-300' : 'text-[var(--color-muted)]'}">
								{step.status === 'done' ? '✓' : step.status === 'failed' ? '✕' : step.status === 'running' ? '●' : '○'}
							</span>
							<div class="min-w-0 flex-1">
								<div class="text-sm {step.status === 'pending' ? 'text-[var(--color-muted)]' : 'text-[#EAF5EE]'}">{step.name}</div>
								{#if step.detail && step.status !== 'pending'}
									<div class="text-xs text-[var(--color-muted)] mt-0.5 break-words">{step.detail}</div>
								{/if}
							</div>
						</li>
					{/each}
				</ol>
				{#if store.run.log.length}
					<div class="mt-4">
						<div class="text-xs text-[var(--color-muted)] mb-1.5">Live log</div>
						<pre class="p-3 rounded-xl bg-[#07110C]/80 border border-[var(--color-line)] text-[11px] leading-relaxed text-[var(--color-muted)] overflow-x-auto max-h-52 whitespace-pre-wrap">{store.run.log.join('\n')}</pre>
					</div>
				{/if}
			</div>
		{:else}
			<p class="mt-4 text-sm text-[var(--color-muted)]">No run yet. When you start, every step above appears here with its real progress and result.</p>
		{/if}
	</div>
</section>

<!-- 04 OUTPUTS -->
<section id="outputs" class="scroll-mt-24 mb-12">
	<div class="flex flex-wrap items-end justify-between gap-3 mb-4">
		<div>
			<div class="text-xs font-mono text-[#36D65C]">SECTION 04</div>
			<h2 class="font-display text-xl sm:text-2xl font-bold">Outputs &amp; download</h2>
			<p class="text-sm text-[var(--color-muted)] mt-1">Preview the real files from this run, approve them, download single files or export the complete ZIP.</p>
		</div>
		{#if outputAssets.length}
			<div class="flex flex-wrap gap-2">
				<button type="button" onclick={approveAll} class="px-4 py-2 rounded-lg glass text-sm hover:bg-white/10">Approve all</button>
				<button type="button" onclick={downloadZip} disabled={zipBusy} class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm disabled:opacity-60">{zipBusy ? 'Packaging…' : 'Download complete package (ZIP)'}</button>
			</div>
		{/if}
	</div>

	{#if outputNotice}
		<div role="status" class="mb-4 px-4 py-2.5 rounded-xl bg-[#0B8F45]/20 border border-[#36D65C]/30 text-sm text-[#36D65C]">{outputNotice}</div>
	{/if}
	{#if store.run?.output?.warnings?.length}
		<div class="mb-4 px-4 py-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-sm text-yellow-200">
			<strong class="block mb-1">Notes from this run</strong>
			<ul class="list-disc pl-4 space-y-1 text-xs">
				{#each store.run.output.warnings as w}<li>{w}</li>{/each}
			</ul>
		</div>
	{/if}

	{#if outputAssets.length === 0}
		<div class="glass rounded-2xl p-8 text-center text-sm text-[var(--color-muted)]">
			No outputs yet. Finish section 01 and 02, then press <a href="#run" class="text-[#36D65C] underline">Run automated production</a>.
		</div>
	{:else}
		{#if store.run?.output}
			<div class="glass rounded-2xl p-4 mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
				<div>
					<div class="font-display font-semibold text-base">{store.run.output.title}</div>
					<div class="text-xs text-[var(--color-muted)] mt-0.5">{outputAssets.length} file(s) · package name <span class="font-mono text-[#36D65C]">{store.run.output.packageName}</span></div>
				</div>
				<div class="flex flex-wrap gap-2 text-xs text-[var(--color-muted)]">
					<span class="px-2.5 py-1 rounded-full border border-[var(--color-line)] bg-white/5">{outputAssets.filter((a) => a.status === 'approved').length} approved</span>
					<span class="px-2.5 py-1 rounded-full border border-[var(--color-line)] bg-white/5">{outputAssets.filter((a) => a.type === 'video').length} video</span>
					<span class="px-2.5 py-1 rounded-full border border-[var(--color-line)] bg-white/5">{outputAssets.filter((a) => a.type === 'image').length} poster</span>
					<span class="px-2.5 py-1 rounded-full border border-[var(--color-line)] bg-white/5">{outputAssets.filter((a) => a.type === 'caption' || a.type === 'article').length} text</span>
				</div>
			</div>
		{/if}
		<div class="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
			{#each outputAssets as a (a.id)}
				<div class="glass rounded-2xl p-4 flex flex-col">
					<div class="h-52 rounded-xl overflow-hidden border border-[var(--color-line)] bg-[#07110C] mb-3 grid place-items-center">
						{#if a.type === 'video'}
							<MediaPreview blobId={a.id} type="video" label={a.name} controls={true} />
						{:else if a.type === 'image'}
							<MediaPreview blobId={a.id} type="image" label={a.name} />
						{:else}
							<MediaPreview blobId={a.id} type={a.type} label={a.name} class="bg-[#07110C]" />
						{/if}
					</div>
					<div class="flex items-start justify-between gap-2">
						<div class="min-w-0">
							<div class="font-medium text-sm break-all">{a.downloadName || a.name}</div>
							<div class="text-xs text-[var(--color-muted)] mt-1">
								{a.type} · {a.format}{a.duration ? ` · ${a.duration}` : ''}{a.sizeBytes ? ` · ${formatBytes(a.sizeBytes)}` : ''}
							</div>
						</div>
						<span class="text-[11px] px-2 py-0.5 rounded-full border shrink-0 {a.status === 'approved' ? 'text-[#36D65C] border-[#36D65C]/40 bg-[#0B8F45]/20' : a.status === 'rejected' ? 'text-red-300 border-red-500/40 bg-red-500/10' : 'text-yellow-300 border-yellow-500/40 bg-yellow-500/10'}">{a.status}</span>
					</div>
					{#if a.hook}<p class="text-xs text-[var(--color-muted)] mt-2 line-clamp-2">Hook: “{a.hook}”</p>{/if}
					{#if a.notes}<p class="text-xs text-red-300 mt-1">{a.notes}</p>{/if}
					<div class="mt-3 pt-3 border-t border-[var(--color-line)] flex flex-wrap items-center gap-2">
						<button type="button" onclick={() => downloadAsset(a)} class="px-3 py-1.5 rounded-lg bg-[#0B8F45]/30 border border-[#36D65C]/40 text-[#36D65C] text-xs font-medium hover:bg-[#0B8F45]/45">Download file</button>
						{#if a.status === 'approved'}
							<button type="button" onclick={() => changeAssetStatus(a, 'rejected')} class="px-3 py-1.5 rounded-lg glass text-xs text-red-300 hover:bg-white/10">Revoke</button>
						{:else if a.status !== 'rejected'}
							<button type="button" onclick={() => changeAssetStatus(a, 'approved')} class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Approve</button>
						{:else}
							<button type="button" onclick={() => changeAssetStatus(a, 'qc_pending')} class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Restore</button>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}

	<div class="mt-6">
		<Toolkit title="Outputs & download guide" summary="What each file is, where it comes from and how approval affects export">
			<ul class="list-disc pl-4 space-y-1.5">
				<li><strong class="text-[#EAF5EE]">Poster PNG</strong> — one image per variant at the chosen ratio (720×1280 for 9:16, 800×800 for 1:1, 1280×720 for 16:9).</li>
				<li><strong class="text-[#EAF5EE]">Video WebM</strong> — recorded live in your browser from the animated canvas. Duration matches section 02. If your browser cannot record video, the run note says so and the poster, captions and copy are still produced.</li>
				<li><strong class="text-[#EAF5EE]">SRT and VTT captions</strong> — the hook and angle lines timed across the video length. Upload them with the video to platforms that accept caption files.</li>
				<li><strong class="text-[#EAF5EE]">Copy pack (.md)</strong> — titles, hook scores, research angles, description, hashtags, variants, sources and rights.</li>
				<li><strong class="text-[#EAF5EE]">Download ZIP</strong> — one package with every file plus <code>manifest.json</code>, source attributions, rights summary, stage list and per-asset metadata.</li>
				<li><strong class="text-[#EAF5EE]">Approve / Revoke</strong> — approved files are marked "cleared for export" in the manifest. Revoking keeps the file downloadable but marks it for review.</li>
			</ul>
		</Toolkit>
	</div>

	<div class="mt-4 glass rounded-2xl p-4 sm:p-5">
		<div class="flex flex-wrap items-center justify-between gap-2 mb-3">
			<div>
				<h3 class="font-display font-semibold">Hook lab — edit and rescore</h3>
				<p class="text-xs text-[var(--color-muted)] mt-0.5">Scores rank candidates from 0 to 1 on curiosity, clarity, surprise, relevance and context. They are a guide, not a guarantee of reach.</p>
			</div>
			<button type="button" onclick={() => { rescoreHooks(); hookNotice = 'All hooks rescored.'; notify('success', 'Hooks rescored', 'The ranked list now uses your latest candidates.'); }} class="px-3 py-1.5 rounded-lg glass text-xs hover:bg-white/10">Rescore all</button>
		</div>
		{#if hookNotice}<div role="status" class="mb-3 px-3 py-2 rounded-lg bg-[#0B8F45]/20 border border-[#36D65C]/30 text-xs text-[#36D65C]">{hookNotice}</div>{/if}
		<div class="grid lg:grid-cols-2 gap-3">
			<div class="space-y-2">
				{#each sortedHooks.slice(0, 5) as h (h.id)}
					<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<div class="flex items-start justify-between gap-3">
							<p class="text-sm">“{h.text}”</p>
							<span class="font-mono text-sm text-[#36D65C] shrink-0">{h.score.toFixed(2)}</span>
						</div>
						<div class="text-xs text-[var(--color-muted)] mt-1">{h.timeRange} · source {h.source}</div>
						<div class="mt-2 grid grid-cols-5 gap-1.5 text-[10px]">
							{#each Object.entries(h.dimensions) as [dim, val]}
								<div>
									<div class="text-[var(--color-muted)] capitalize truncate">{dim}</div>
									<div class="h-1 mt-1 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#0B8F45] to-[#36D65C]" style="width:{(val as number) * 100}%"></div></div>
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
			<form class="space-y-2" onsubmit={submitHook}>
				<label for="hook-candidate" class="text-xs text-[var(--color-muted)] block">Add your own hook candidate</label>
				<input id="hook-candidate" bind:value={hookCandidate} placeholder="Example: Why most graduates fail the first job interview." class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm placeholder:text-[var(--color-muted)]" />
				<label for="hook-source" class="text-xs text-[var(--color-muted)] block">Attach to source</label>
				<select id="hook-source" bind:value={hookSource} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
					{#each store.sources as s}<option value={s.id}>{s.id} · {s.title.slice(0, 42)} ({s.rights})</option>{/each}
				</select>
				<button type="submit" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Add candidate</button>
				<p class="text-xs text-[var(--color-muted)]">The next run uses the top ranked hooks. Rescore or reorder to influence which hook leads.</p>
			</form>
		</div>
	</div>
</section>

<!-- 05 PUBLISH -->
<section id="publish" class="scroll-mt-24 mb-12">
	<div class="mb-4">
		<div class="text-xs font-mono text-[#36D65C]">SECTION 05</div>
		<h2 class="font-display text-xl sm:text-2xl font-bold">Publish &amp; schedule</h2>
		<p class="text-sm text-[var(--color-muted)] mt-1">Connect a destination, queue an approved file and download its publish kit. External posting is a separate policy switch.</p>
	</div>

	<div class="grid lg:grid-cols-2 gap-4">
		<div class="glass rounded-2xl p-5">
			<h3 class="font-display font-semibold mb-3">Platform connections</h3>
			<ul class="space-y-2 text-sm">
				{#each store.platforms as p (p.id)}
					<li class="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5">
						<span>{p.name} <span class="text-xs {p.connected ? 'text-[#36D65C]' : 'text-[var(--color-muted)]'}">· {p.connected ? 'Connected' : 'Not connected'}</span></span>
						<button type="button" onclick={() => togglePlatformNotice(p.id)} class="text-xs px-2.5 py-1 rounded-lg glass hover:bg-white/10">{p.connected ? 'Disconnect' : 'Connect'}</button>
					</li>
				{/each}
			</ul>
			<p class="text-xs text-[var(--color-muted)] mt-3">
				Connection state is saved in this workspace for routing and auto-publish. Direct upload to a platform still needs that platform's API credentials; until then the queue gives you a publish kit (caption, time, rights note) plus the approved media file from section 04.
			</p>
		</div>
		<div class="glass rounded-2xl p-5">
			<h3 class="font-display font-semibold mb-3">Approval policy</h3>
			<div class="space-y-2 text-sm">
				<div class="flex justify-between gap-3"><span class="text-[var(--color-muted)]">Publishing</span><span>{store.policies.externalPublishing ? 'External publishing allowed (Level 3)' : 'Approval required'}</span></div>
				<div class="flex justify-between gap-3"><span class="text-[var(--color-muted)]">Human approval before publishing</span><span>{store.policies.approvalRequired ? 'Required' : 'Not required'}</span></div>
				<div class="flex justify-between gap-3"><span class="text-[var(--color-muted)]">Auto-publish preference</span><span>{store.preferences.autoPublish ? 'On' : 'Off'}</span></div>
			</div>
			<a href="/admin" class="inline-flex mt-4 text-xs text-[#36D65C] hover:underline">Change policies in Administration → Quotas &amp; policies</a>
		</div>
		<form class="glass rounded-2xl p-5 lg:col-span-2 grid md:grid-cols-4 gap-3 items-end" onsubmit={schedule}>
			<div>
				<label for="pub-asset" class="text-xs text-[var(--color-muted)] mb-1 block">Approved asset</label>
				<select id="pub-asset" bind:value={pubAssetId} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
					<option value="">Newest approved asset</option>
					{#each approvedAssets as a}<option value={a.id}>{a.name}</option>{/each}
				</select>
			</div>
			<div>
				<label for="pub-platform" class="text-xs text-[var(--color-muted)] mb-1 block">Connected platform</label>
				<select id="pub-platform" bind:value={pubPlatform} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm">
					{#each connectedPlatforms as p}<option value={p.id}>{p.name}</option>{/each}
				</select>
			</div>
			<div>
				<label for="pub-when" class="text-xs text-[var(--color-muted)] mb-1 block">Schedule (optional)</label>
				<input id="pub-when" type="datetime-local" bind:value={pubWhen} class="w-full px-3 py-2 rounded-lg bg-white/5 border border-[var(--color-line)] text-sm" />
			</div>
			<button type="submit" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm">Queue post</button>
		</form>
		<div class="glass rounded-2xl p-5 lg:col-span-2">
			<h3 class="font-display font-semibold mb-3">Publishing queue</h3>
			{#if pubNotice}<div role="status" class="mb-3 px-3 py-2 rounded-lg bg-[#0B8F45]/20 border border-[#36D65C]/30 text-xs text-[#36D65C]">{pubNotice}</div>{/if}
			{#if store.posts.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No posts queued. Approve an output in section 04, then queue it above. Posts wait for your approval when the policy requires it.</p>
			{:else}
				<ul class="space-y-2 text-sm">
					{#each store.posts as p (p.id)}
						<li class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-white/5">
							<span class="min-w-0">
								<span class="break-all">{p.asset}</span> → {p.platform}
								<span class="block text-xs text-[var(--color-muted)] mt-0.5">{p.when}</span>
							</span>
							<span class="flex flex-wrap items-center gap-2">
								<span class="text-xs px-2 py-0.5 rounded-full border border-[var(--color-line)] {p.status === 'scheduled' ? 'text-[#36D65C]' : 'text-yellow-300'}">{p.status.replace('_', ' ')}</span>
								{#if p.status === 'awaiting_approval'}
									<button type="button" onclick={() => approveQueuedPost(p.id)} class="text-xs text-[#36D65C] hover:underline">Approve</button>
								{/if}
								<button type="button" onclick={() => downloadPostKit(p.id)} class="text-xs text-[#EAF5EE] hover:text-[#36D65C] hover:underline">Publish kit</button>
								<button type="button" onclick={() => removeQueuedPost(p.id)} class="text-xs text-red-300 hover:underline">Remove</button>
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
</section>

<!-- 06 INSIGHTS -->
<section id="insights" class="scroll-mt-24">
	<div class="mb-4">
		<div class="text-xs font-mono text-[#36D65C]">SECTION 06</div>
		<h2 class="font-display text-xl sm:text-2xl font-bold">Insights, skills &amp; run history</h2>
		<p class="text-sm text-[var(--color-muted)] mt-1">Live counts from this workspace. They update as you add real sources and run productions.</p>
	</div>

	<div class="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Approved assets</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{k.approvedAssets}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Waiting for review</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{k.reviewAssets}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Pipeline runs stored</div><div class="font-display text-3xl font-bold mt-2 text-gradient">{store.pipelines.length}</div></div>
		<div class="glass rounded-2xl p-5"><div class="text-xs text-[var(--color-muted)]">Estimated model spend</div><div class="font-display text-3xl font-bold mt-2 text-gradient">${estimatedCost()}</div></div>
	</div>

	<div class="grid lg:grid-cols-2 gap-4">
		<div class="glass rounded-2xl p-5">
			<h3 class="font-display font-semibold mb-4">Assets by quality status</h3>
			<div class="space-y-3">
				{#each statusCounts as row}
					<div>
						<div class="flex justify-between text-xs mb-1"><span class="text-[var(--color-muted)]">{maxSectionLabel[row.status] ?? row.status}</span><span>{row.count}</span></div>
						<div class="h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#0B8F45] to-[#36D65C]" style="width:{(row.count / maxCount) * 100}%"></div></div>
					</div>
				{/each}
			</div>
			<h3 class="font-display font-semibold text-sm mt-5 mb-2">Rights distribution</h3>
			<div class="flex flex-wrap gap-2 text-xs">
				{#each rightsOptions as r}
					<span class="px-2.5 py-1 rounded-full border border-[var(--color-line)] bg-white/5">{r.replace('_', ' ')}: {store.sources.filter((s) => s.rights === r).length}</span>
				{/each}
			</div>
		</div>

		<div class="glass rounded-2xl p-5">
			<h3 class="font-display font-semibold mb-3">Skills invoked by runs</h3>
			<ul class="space-y-1.5 text-sm">
				{#each store.skills as s (s.id)}
					<li class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white/5">
						<span class="min-w-0"><span class="font-mono text-xs text-[#36D65C]">{s.id}</span><span class="block text-xs text-[var(--color-muted)] truncate">{s.description}</span></span>
						<span class="text-xs text-[var(--color-muted)] shrink-0">{s.invocations.toLocaleString()} calls · {s.status}</span>
					</li>
				{/each}
			</ul>
			<h3 class="font-display font-semibold text-sm mt-5 mb-2">Recent runs</h3>
			{#if store.pipelines.length === 0}
				<p class="text-sm text-[var(--color-muted)]">No runs yet. Runs appear here after section 03 completes.</p>
			{:else}
				<ul class="space-y-1.5 text-sm">
					{#each store.pipelines.slice(0, 6) as run (run.id)}
						<li class="flex flex-wrap justify-between gap-2 px-3 py-2 rounded-lg bg-white/5">
							<span>{run.pipeline}</span>
							<span class="text-xs text-[var(--color-muted)] font-mono">{run.started} · {run.status}</span>
						</li>
					{/each}
				</ul>
			{/if}
			<a href="/admin" class="inline-flex mt-4 text-xs text-[#36D65C] hover:underline">Open Administration for quotas, policies and the audit log →</a>
		</div>
	</div>
</section>
