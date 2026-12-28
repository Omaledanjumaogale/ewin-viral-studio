<script lang="ts">
	import { page } from '$app/state';
	const isStaff = $derived(
		Boolean(
			page.data.user &&
				(page.data.user.role === 'super_admin' || page.data.user.role === 'staff')
		)
	);
	const toc = [
		{ href: '#setup', label: 'Setup before you start' },
		{ href: '#dashboard', label: 'Open the workflow dashboard' },
		{ href: '#sources', label: '01 · Source library' },
		{ href: '#settings', label: '02 · Production settings' },
		{ href: '#run', label: '03 · Run the pipeline' },
		{ href: '#outputs', label: '04 · Outputs & download' },
		{ href: '#publish', label: '05 · Publish & schedule' },
		{ href: '#insights', label: '06 · Insights & skills' },
		{ href: '#admin', label: 'Administration console' },
		{ href: '#deploy', label: 'Deploy & secrets' },
		{ href: '#troubleshooting', label: 'Troubleshooting' }
	];

	const rightsRows = [
		['cleared', 'You own the file or have written permission / a licence for this use.', 'Upload your own interview clip and choose "I own it / I have a licence (cleared)".'],
		['pending_review', 'Permission is not confirmed yet. The source is blocked from production.', 'Add a link you found, keep it pending, and clear it later after checking permission.'],
		['restricted', 'The licence does not allow this kind of use.', 'A film clip that forbids social edits. Keep it blocked.'],
		['unknown', 'No rights information is available.', 'A re-posted video with no source details. Treat as blocked.'],
		['expired', 'Permission has run out.', 'A clip licensed for last month only. Renew or replace it.']
	];

	const fieldGuide = [
		['Campaign title', 'Optional. Used in filenames and the ZIP name. Leave blank to use the first hook.', 'AI Skills for Graduates — Launch'],
		['Brief', 'What the content should say, who it is for and what action you want. 1–3 sentences.', 'Explain student budgeting in three quick tips for first-year students.'],
		['Objective', 'The shape of the result. Also helps Auto pick the pipeline.', 'Short-form video campaign'],
		['Pipeline', 'Auto picks the best route from selected sources and objective. Pick A–G to force a route.', 'Auto — pick the best pipeline'],
		['Franchise / series', 'The E-WIN series label shown in the output and the copy.', 'Money Matters'],
		['Audience', 'Who the post is for. The research angles and descriptions use it.', 'Students'],
		['Brand profile', 'Which brand appears on the output. Add brands in Administration → Brands.', 'E-WIN (default)'],
		['Visual family', 'The look and layout tone of the poster and video.', 'Cinematic documentary'],
		['Brand presence', 'How strong the brand label is on the frame.', 'Balanced brand'],
		['Aspect ratio', '9:16 for Reels/Shorts/TikTok, 1:1 for feed posts, 16:9 for YouTube and slides.', '9:16'],
		['Video length', '6, 10, 15 or 20 seconds. Recording takes about this long per variant because it captures in real time.', '6 seconds'],
		['Variants', '1–3 versions with different hooks, palettes and ratios.', '2'],
		['Hooks to keep', 'How many ranked hook lines to keep from the brief and transcripts.', '3'],
		['Call to action', 'The action line drawn on the video and written in the copy.', 'Learn more at ewinproject.org'],
		['E-WIN destination', 'The destination named in the copy pack description.', 'E-WIN Opportunity Radar'],
		['Autonomy level', 'How much the system prepares on its own. Publishing still follows policy.', 'Level 2 — Autonomous preparation'],
		['Burn captions on video', 'Draws the hook and angle lines over the video, and still writes SRT/VTT files.', 'On'],
		['Show brand identifier', 'Draws the EW badge, brand name and franchise label.', 'On'],
		['Auto-approve passed outputs', 'Passing files become approved right away so you can download them immediately.', 'On'],
		['Auto-queue for publishing', 'After a passed run, queue the primary asset for a connected platform. Requires external publishing in Administration.', 'Off']
	];
</script>

<div class="max-w-7xl mx-auto px-5 lg:px-8 py-10 lg:py-14">
	<div class="grid lg:grid-cols-[240px_1fr] gap-10">
		<aside class="hidden lg:block">
			<div class="sticky top-24 glass rounded-2xl p-4">
				<div class="text-xs uppercase tracking-widest text-[var(--color-muted)] mb-3">On this page</div>
				<nav class="space-y-1 text-sm" aria-label="Guide contents">
					{#each toc as item}
						<a href={item.href} class="block px-2.5 py-1.5 rounded-lg text-[var(--color-muted)] hover:text-[#36D65C] hover:bg-white/5">{item.label}</a>
					{/each}
				</nav>
			</div>
		</aside>

		<div class="min-w-0">
			<details class="lg:hidden glass rounded-xl mb-6 px-4 py-3">
				<summary class="cursor-pointer text-sm font-medium text-[#EAF5EE]">On this page</summary>
				<nav class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm" aria-label="Guide contents on mobile">
					{#each toc as item}
						<a href={item.href} class="block px-2.5 py-2 rounded-lg text-[var(--color-muted)] hover:text-[#36D65C] hover:bg-white/5">{item.label}</a>
					{/each}
				</nav>
			</details>
			<div class="mb-8">
				<div class="text-xs uppercase tracking-widest text-[#36D65C] mb-2">Software guide</div>
				<h1 class="font-display text-3xl sm:text-4xl font-bold leading-tight">How to use E-WIN Viral Studio</h1>
				<p class="mt-3 text-sm sm:text-base text-[var(--color-muted)] leading-relaxed max-w-3xl">
					This guide walks through every section of the workflow dashboard. It tells you what to set up, where to type each input,
					what every dropdown option means, and what happens after you press run. Follow it from top to bottom for your first production.
				</p>
				{#if isStaff}
					<div class="mt-5 flex flex-wrap gap-2 text-xs">
						<a href="/studio" class="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold">Open the workflow dashboard</a>
						<a href="/studio#sources" class="px-4 py-2 rounded-xl glass hover:bg-white/5">Jump to sources</a>
					</div>
				{/if}
			</div>

			<!-- SETUP -->
			<section id="setup" class="scroll-mt-24 mb-10 glass-strong rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Setup before you start</h2>
				<p class="text-sm text-[var(--color-muted)] mt-2">You only need to do this once for a deployment. Local production runs need no accounts.</p>
				<div class="mt-4 grid md:grid-cols-2 gap-4 text-sm">
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<h3 class="font-display font-semibold">1. For local use on this computer</h3>
						<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
							<li>Install Node.js 22 or newer.</li>
							<li>Run <code class="text-[#36D65C]">npm ci</code> in the project folder.</li>
							<li>Copy <code>.env.example</code> to <code>.env</code> and set a 16+ character value for <code>ADMIN_SESSION_SECRET</code>.</li>
							<li>Run <code class="text-[#36D65C]">npm run dev -- --host 0.0.0.0 --port 3000</code>.</li>
							<li>Open the URL shown in the terminal. The workflow is at <code>/studio</code>.</li>
						</ol>
					</div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<h3 class="font-display font-semibold">2. For the live Cloudflare deployment</h3>
						<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
							<li>In Cloudflare, open your Worker → <strong>Settings → Variables and Secrets</strong>.</li>
							<li>Add a <strong>Secret</strong> named <code class="text-[#36D65C]">ADMIN_SESSION_SECRET</code> with a random value of 32+ characters.</li>
							<li>The build command is <code class="text-[#36D65C]">npm run build</code> and the deploy command is <code class="text-[#36D65C]">npx wrangler deploy</code>. No dashboard change is needed.</li>
							<li>Open <code>/admin</code> and sign in with the super admin email and password. The secret is never stored in the repository; it signs the session cookie at runtime.</li>
						</ol>
					</div>
				</div>
				<div class="mt-4 p-3 rounded-xl bg-[#07110C]/70 border border-[var(--color-line)] text-xs text-[var(--color-muted)]">
					Optional: set <code>VITE_CONVEX_URL</code> when you connect a Convex deployment. Without it the workspace stores data in this browser. Uploaded media and rendered files live in IndexedDB on this device, not on a server.
				</div>
			</section>

			<!-- DASHBOARD -->
			<section id="dashboard" class="scroll-mt-24 mb-10">
				<h2 class="font-display text-2xl font-bold">Open the workflow dashboard</h2>
				<p class="text-sm text-[var(--color-muted)] mt-2 leading-relaxed">
					Go to <code class="text-[#36D65C]">/studio</code> from the header ("Open workflow") or the sidebar ("Workflow dashboard").
					All production work happens on this one page. The sidebar and the pills at the top jump to the six sections of the same page;
					they do not open separate dashboards. Work from top to bottom:
				</p>
				<div class="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
					<div class="glass rounded-xl p-4"><div class="font-mono text-xs text-[#36D65C]">01 Sources</div><div class="text-[var(--color-muted)] mt-1 text-xs">Add or tick cleared media, links and transcripts.</div></div>
					<div class="glass rounded-xl p-4"><div class="font-mono text-xs text-[#36D65C]">02 Settings</div><div class="text-[var(--color-muted)] mt-1 text-xs">Choose brief, style, ratio, length and output options.</div></div>
					<div class="glass rounded-xl p-4"><div class="font-mono text-xs text-[#36D65C]">03 Run</div><div class="text-[var(--color-muted)] mt-1 text-xs">Press one button and watch each step finish.</div></div>
					<div class="glass rounded-xl p-4"><div class="font-mono text-xs text-[#36D65C]">04 Outputs</div><div class="text-[var(--color-muted)] mt-1 text-xs">Preview, approve, download files or the full ZIP.</div></div>
					<div class="glass rounded-xl p-4"><div class="font-mono text-xs text-[#36D65C]">05 Publish</div><div class="text-[var(--color-muted)] mt-1 text-xs">Queue approved files and download publish kits.</div></div>
					<div class="glass rounded-xl p-4"><div class="font-mono text-xs text-[#36D65C]">06 Insights</div><div class="text-[var(--color-muted)] mt-1 text-xs">Live counts, skills usage and run history.</div></div>
				</div>
			</section>

			<!-- SOURCES -->
			<section id="sources" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 01</div>
				<h2 class="font-display text-2xl font-bold mt-1">Source library — what to add and where</h2>
				<p class="text-sm text-[var(--color-muted)] mt-2">You add sources in the two forms at the top of section 01. The table below lists every source with a "Use" tick box, a rights dropdown and transcript tools.</p>
				<div class="mt-4 grid md:grid-cols-2 gap-4 text-sm">
					<div>
						<h3 class="font-display font-semibold">Add a permitted link</h3>
						<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
							<li>Type the full URL in the <strong>Link URL</strong> field. Example: <code>https://example.com/talk/ai-future</code>.</li>
							<li>Pick the platform (YouTube, TikTok, Instagram, X, Web or Podcast).</li>
							<li>Pick the rights status. Default is <code>pending_review</code>. Change it to <code>cleared</code> only when you have permission.</li>
							<li>Press <strong>Add link</strong>. The source is added and ticked automatically.</li>
						</ol>
					</div>
					<div>
						<h3 class="font-display font-semibold">Upload owned or licensed media</h3>
						<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
							<li>Choose the rights basis first: "I own it / I have a licence (cleared)", "I need to confirm permission", "Licensed library file" or "Restricted".</li>
							<li>Click the file field and pick one file. Accepted: video, audio, image, <code>.txt</code>, <code>.md</code>, <code>.srt</code>, <code>.vtt</code>, <code>.json</code>.</li>
							<li>Wait for the status line "Reading file metadata…" to finish. A video gets its duration, size and a poster frame; an audio file gets its waveform peaks; caption files become clean transcript text.</li>
							<li>Press <strong>Add transcript</strong> on any row to paste what is said in a video, audio or link. The pipeline uses this text for hooks and research.</li>
						</ol>
					</div>
				</div>
				<div class="mt-4">
					<h3 class="font-display font-semibold text-sm">What each rights status means</h3>
					<div class="hidden sm:block mt-2 overflow-x-auto">
						<table class="w-full text-xs sm:text-sm">
							<thead class="text-[var(--color-muted)]"><tr><th class="text-left py-2 pr-4">Status</th><th class="text-left py-2 pr-4">Meaning</th><th class="text-left py-2">Example</th></tr></thead>
							<tbody>
								{#each rightsRows as row}
									<tr class="border-t border-[var(--color-line)] align-top">
										<td class="py-2 pr-4 font-mono text-[#36D65C] whitespace-nowrap">{row[0]}</td>
										<td class="py-2 pr-4 text-[var(--color-muted)]">{row[1]}</td>
										<td class="py-2 text-[var(--color-muted)]">{row[2]}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<div class="sm:hidden mt-2 space-y-2 text-xs">
						{#each rightsRows as row}
							<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
								<div class="font-mono text-[#36D65C]">{row[0]}</div>
								<p class="mt-1 text-[var(--color-muted)]"><strong class="text-[#EAF5EE]">Meaning:</strong> {row[1]}</p>
								<p class="mt-1 text-[var(--color-muted)]"><strong class="text-[#EAF5EE]">Example:</strong> {row[2]}</p>
							</div>
						{/each}
					</div>
				</div>
				<div class="mt-4 p-3 rounded-xl bg-[#07110C]/70 border border-[var(--color-line)] text-xs text-[var(--color-muted)]">
					<strong class="text-[#EAF5EE]">Automatic replacement of sample data:</strong> when you add your first real source, the sample sources and hooks disappear,
					so the library only shows your own data. When you run your first real production, sample assets and campaigns are replaced by your outputs.
					You can also press <strong>Remove sample records</strong> at any time.
				</div>
			</section>

			<!-- SETTINGS -->
			<section id="settings" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 02</div>
				<h2 class="font-display text-2xl font-bold mt-1">Production settings — every field explained</h2>
				<p class="text-sm text-[var(--color-muted)] mt-2">Fill in section 02 once per production. All values are saved in this browser as you change them. The table shows where each field is and a good example.</p>
				<div class="hidden md:block mt-4 overflow-x-auto">
					<table class="w-full text-xs sm:text-sm min-w-[640px]">
						<thead class="text-[var(--color-muted)]"><tr><th class="text-left py-2 pr-4">Field</th><th class="text-left py-2 pr-4">What it means</th><th class="text-left py-2">Example input</th></tr></thead>
						<tbody>
							{#each fieldGuide as row}
								<tr class="border-t border-[var(--color-line)] align-top">
									<td class="py-2 pr-4 font-medium whitespace-nowrap">{row[0]}</td>
									<td class="py-2 pr-4 text-[var(--color-muted)]">{row[1]}</td>
									<td class="py-2 text-[var(--color-muted)]">{row[2]}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<div class="md:hidden mt-4 space-y-2 text-xs">
					{#each fieldGuide as row}
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
							<div class="font-medium text-[#EAF5EE]">{row[0]}</div>
							<p class="mt-1 text-[var(--color-muted)]">{row[1]}</p>
							<p class="mt-1 text-[var(--color-muted)]"><strong class="text-[#36D65C]">Example:</strong> {row[2]}</p>
						</div>
					{/each}
				</div>
				<div class="mt-4">
					<h3 class="font-display font-semibold text-sm">Which pipeline should I choose?</h3>
					<div class="mt-2 grid sm:grid-cols-2 gap-2 text-xs">
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">Auto</strong> — picks from your selected sources and objective. Best for a first run.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong>A · Topic → Campaign</strong> — a topic or brief becomes a full campaign package.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong>B · Link / upload → assets</strong> — best when one video or image is the creative source.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong>C · Multi-source editorial</strong> — several cleared sources become one editorial package.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong>D · Batch variations</strong> — several hooks, palettes and ratios for testing.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong>E · Audio-to-content</strong> — an audio file becomes captioned video with a waveform visualizer.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong>F · Film editorial</strong> — a licensed film or long video becomes an editorial package.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong>G · Repackaging</strong> — an approved master or image gets new ratios and copy.</div>
					</div>
				</div>
			</section>

			<!-- RUN -->
			<section id="run" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 03</div>
				<h2 class="font-display text-2xl font-bold mt-1">Run the pipeline — what happens when you press the button</h2>
				<div class="grid lg:grid-cols-2 gap-6 mt-4">
					<div class="text-sm space-y-3">
						<p>Check the four readiness cards:</p>
						<ul class="list-disc pl-4 space-y-1.5 text-[var(--color-muted)]">
							<li><strong class="text-[#EAF5EE]">Brief</strong> green when your brief has 8+ characters.</li>
							<li><strong class="text-[#EAF5EE]">Rights gate</strong> green when at least one selected source is <code>cleared</code>.</li>
							<li><strong class="text-[#EAF5EE]">Credits</strong> green when 12 credits remain. Raise the limit in Administration if needed.</li>
							<li><strong class="text-[#EAF5EE]">Result shape</strong> shows how many variants, which ratio and how many seconds you will get.</li>
						</ul>
						<p>Press <strong>Run automated production</strong>. The button disables while the run is active and a progress bar sticks to the top of the page.</p>
						<p>Each step appears in order with ○ waiting, ● running, ✓ done or ✕ failed, plus a one-line result. The live log below keeps the full history of this run.</p>
						<p>Video capture is real time: one 6-second variant takes about 6 seconds to record, two variants about 12 seconds. You can switch tabs; the run continues and updates when you return.</p>
					</div>
					<div class="space-y-2 text-xs">
						{#each [['Validate brief & preferences', 'Checks the brief, duration, credits and selected sources. Auto-selects all cleared sources if none are ticked.'], ['Rights gate check', 'Keeps only sources marked cleared. Lists blocked sources and stops with a clear message if none pass.'], ['Load sources, transcripts & media', 'Reads real files from IndexedDB: poster frames, transcripts and audio peaks.'], ['Extract keywords & research angles', 'Finds recurring keywords and drafts five story angles for your audience.'], ['Generate & score hooks', 'Pulls sentences from transcripts and the brief, adds template hooks, scores each and keeps the top ranked ones.'], ['Create campaign & matrix', 'Saves a campaign with your settings and builds the variant list (hook + ratio per variant).'], ['Render posters & videos', 'Draws each variant on a canvas, saves a PNG poster and records a WebM video.'], ['Build captions, copy & files', 'Writes SRT and VTT captions and a Markdown copy pack with hooks, angles, titles, description and hashtags.'], ['Run quality checks', 'Confirms every file exists, is not empty and that sources are still cleared. Auto-approves when your toggle is on.'], ['Package outputs', 'Stores the output list, updates skills and credits, records the run history and prepares the ZIP.']] as [name, desc]}
							<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><div class="font-medium text-[#EAF5EE]">{name}</div><div class="text-[var(--color-muted)] mt-1">{desc}</div></div>
						{/each}
					</div>
				</div>
			</section>

			<!-- OUTPUTS -->
			<section id="outputs" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 04</div>
				<h2 class="font-display text-2xl font-bold mt-1">Outputs &amp; download — how to get your files</h2>
				<div class="mt-4 grid md:grid-cols-2 gap-6 text-sm">
					<div class="space-y-2 text-[var(--color-muted)]">
						<p><strong class="text-[#EAF5EE]">Preview cards</strong> show each real file from the run: video player for WebM, image for posters, and a text preview for captions and the copy pack.</p>
						<p><strong class="text-[#EAF5EE]">Download file</strong> saves that one file. <strong class="text-[#EAF5EE]">Download complete package (ZIP)</strong> packs every output plus <code>manifest.json</code>, source attributions, rights summary, stage list, per-asset metadata and a campaign summary.</p>
						<p><strong class="text-[#EAF5EE]">Approve / Revoke</strong> changes the export status. Approved files are listed in the manifest as "cleared_for_export".</p>
						<p><strong class="text-[#EAF5EE]">Hook lab</strong> below the cards lets you add a hook candidate, rescore all hooks and see the five score dimensions. Better hooks change what the next run puts on the video.</p>
					</div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<div class="font-display font-semibold">What is inside the ZIP</div>
						<pre class="text-[11px] text-[var(--color-muted)] mt-2 whitespace-pre-wrap">{"<campaign-slug>/\n  manifest.json\n  <slug>-v1-9x16-poster.png\n  <slug>-v1-9x16.webm\n  <slug>.srt\n  <slug>.vtt\n  <slug>-copy-pack.md\n  campaign-manifest/\n    campaign.json\n    stages.md\n  source-attributions/\n    sources.json\n  rights-summary/\n    rights-summary.txt\n  asset-manifest/\n    <file>.meta.json\n  campaign-summary/\n    summary.md"}</pre>
					</div>
				</div>
			</section>

			<!-- PUBLISH -->
			<section id="publish" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 05</div>
				<h2 class="font-display text-2xl font-bold mt-1">Publish &amp; schedule</h2>
				<div class="mt-3 grid md:grid-cols-2 gap-6 text-sm text-[var(--color-muted)]">
					<div class="space-y-2">
						<p><strong class="text-[#EAF5EE]">Platform connections</strong> — press Connect on the platforms you use. The state is saved and used to route scheduled posts and auto-publish.</p>
						<p><strong class="text-[#EAF5EE]">Queue a post</strong> — pick an approved asset (or leave "Newest approved asset"), pick a connected platform, choose a date and time if you want, then press Queue post.</p>
						<p><strong class="text-[#EAF5EE]">Approval queue</strong> — when "Human approval before publishing" is on in Administration, queued posts start as <code>awaiting approval</code>. Press Approve to mark them <code>scheduled</code>.</p>
						<p><strong class="text-[#EAF5EE]">Publish kit</strong> — downloads a text file with the asset name, platform, time, hook, CTA, rights status and campaign details. Attach the approved media file from section 04.</p>
					</div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<div class="font-display font-semibold text-[#EAF5EE]">About direct posting</div>
						<p class="mt-2">A browser-only workspace cannot post to YouTube, TikTok, Instagram or X without each platform's API credentials and an OAuth approval. This section prepares and tracks the queue and gives you the kit to post. When you connect a publishing backend, the queue is the place where it plugs in.</p>
					</div>
				</div>
			</section>

			<!-- INSIGHTS -->
			<section id="insights" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 06</div>
				<h2 class="font-display text-2xl font-bold mt-1">Insights, skills &amp; run history</h2>
				<p class="text-sm text-[var(--color-muted)] mt-2">Every number here comes from the current workspace, not a fixed mock:</p>
				<ul class="list-disc pl-4 mt-2 space-y-1.5 text-sm text-[var(--color-muted)]">
					<li><strong class="text-[#EAF5EE]">Approved assets</strong> and <strong class="text-[#EAF5EE]">Waiting for review</strong> count every file in the library.</li>
					<li><strong class="text-[#EAF5EE]">Pipeline runs stored</strong> counts recorded runs; the list shows each run name, start time and result.</li>
					<li><strong class="text-[#EAF5EE]">Estimated model spend</strong> uses credits used × $0.00042.</li>
					<li><strong class="text-[#EAF5EE]">Assets by quality status</strong> and <strong class="text-[#EAF5EE]">Rights distribution</strong> update as you approve, revoke or change rights.</li>
					<li><strong class="text-[#EAF5EE]">Skills invoked by runs</strong> increases each time a run uses hook detection, the rights gate, rendering, creative diversity, destination matching or transcription.</li>
				</ul>
			</section>

			<!-- ADMIN -->
			<section id="admin" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#F59A23]">ADMINISTRATION</div>
				<h2 class="font-display text-2xl font-bold mt-1">Administration console</h2>
				<p class="text-sm text-[var(--color-muted)] mt-2">Open <code>/admin</code>. If you are signed out you are sent to <code>/admin/login</code>. Use the super admin email and the password configured for this deployment.</p>
				<div class="mt-4 grid md:grid-cols-2 gap-3 text-sm">
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><h3 class="font-display font-semibold">Tabs and what they control</h3>
						<ul class="list-disc pl-4 mt-2 space-y-1.5 text-[var(--color-muted)] text-xs">
							<li><strong class="text-[#EAF5EE]">Overview</strong> — counts, platform health, security posture and Reset sample data.</li>
							<li><strong class="text-[#EAF5EE]">Users &amp; roles</strong> — invite users, change roles (Super Admin, Admin, Editor, Reviewer, Viewer), suspend or reactivate. The super admin account is protected.</li>
							<li><strong class="text-[#EAF5EE]">Organizations</strong> — create organizations with plan and seat counts.</li>
							<li><strong class="text-[#EAF5EE]">Brands</strong> — add brand names that appear in the production settings dropdown.</li>
							<li><strong class="text-[#EAF5EE]">Quotas &amp; policies</strong> — monthly credit limit, human approval before publishing, block unknown rights, allow external publishing (Level 3), training opt-out and retention days.</li>
							<li><strong class="text-[#EAF5EE]">Audit log</strong> — every source, rights, run, export and admin action.</li>
						</ul>
					</div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><h3 class="font-display font-semibold">Security notes</h3>
						<ul class="list-disc pl-4 mt-2 space-y-1.5 text-[var(--color-muted)] text-xs">
							<li>The password is never stored. Only a PBKDF2-SHA256 hash is kept in the server code.</li>
							<li>Sessions use an HTTP-only, SameSite=Lax signed cookie valid for 8 hours.</li>
							<li>The signing key is read from <code>ADMIN_SESSION_SECRET</code> in the Cloudflare environment. It is not in the repository. If the secret is missing, sign-in fails with a clear setup message.</li>
							<li>Changing the secret signs out every admin session at once.</li>
						</ul>
					</div>
				</div>
			</section>

			<!-- DEPLOY -->
			<section id="deploy" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Deploy &amp; secrets</h2>
				<div class="mt-3 text-sm text-[var(--color-muted)] space-y-3">
					<p>The Worker builds with <code>npm run build</code> and deploys with <code>npx wrangler deploy</code>. No dashboard command change is needed.</p>
					<pre class="p-3 rounded-xl bg-[#07110C]/80 border border-[var(--color-line)] text-xs whitespace-pre-wrap text-[var(--color-muted)]">{"# Set the admin session signing secret in Cloudflare (one time)\nnpx wrangler secret put ADMIN_SESSION_SECRET\n\n# Local production check\nnpm run check\nnpm run build\nnpm run preview -- --host 0.0.0.0 --port 4181"}</pre>
					<p>You can also add the secret in the Cloudflare dashboard: Worker → Settings → Variables and Secrets → Add → Secret, name <code>ADMIN_SESSION_SECRET</code>. Generate a value with a password manager or <code>openssl rand -base64 32</code>.</p>
				</div>
				<figure class="glass rounded-2xl p-3 mt-5">
					<img src="/images/architecture.webp" alt="E-WIN Viral Studio architecture reference showing skills, pipelines and ecosystem integrations" width="1200" height="1313" loading="lazy" class="rounded-xl w-full h-auto" />
					<figcaption class="text-xs text-[var(--color-muted)] px-2 pt-3 pb-1">Reference: the architecture the studio is built around — discovery, analysis, creative skills, editing and publishing in one pipeline, connected to the wider E-WIN ecosystem.</figcaption>
				</figure>
			</section>

			<!-- TROUBLESHOOTING -->
			<section id="troubleshooting" class="scroll-mt-24 mb-10">
				<h2 class="font-display text-2xl font-bold">Troubleshooting</h2>
				<div class="mt-4 grid md:grid-cols-2 gap-3">
					{#each [['The run stopped with "No selected source passed the rights gate".', 'Go to section 01, tick at least one source and set its rights dropdown to cleared.'], ['The run stopped with "Add a campaign brief with at least 8 characters".', 'Type a brief in section 02, or press an Example button to fill one.'], ['Video files are missing but posters and text are there.', 'Your browser blocked canvas recording (MediaRecorder). Use a recent Chrome, Edge, Firefox or Safari, keep the tab open during the run, and try again. The run note lists this warning.'], ['Posters and videos show no labels after switching to a new device.', 'Files are stored in the browser that created them. Download the ZIP before clearing browser data or changing devices.'], ['Sign-in says "Admin sign-in is not configured".', 'Add ADMIN_SESSION_SECRET in Cloudflare variables and secrets (or in .env locally), then reload the login page.'], ['The screen still shows old sample campaigns.', 'Press Remove sample records in section 01 or Reset sample data in Administration → Overview.']] as [q, a]}
						<div class="glass rounded-xl p-4">
							<div class="font-medium text-sm">{q}</div>
							<p class="text-xs text-[var(--color-muted)] mt-1.5 leading-relaxed">{a}</p>
						</div>
					{/each}
				</div>
			</section>

			<div class="glass-strong rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<div>
					<div class="font-display font-semibold text-lg">Ready to try it?</div>
					<p class="text-sm text-[var(--color-muted)] mt-1">Open the dashboard, check the sample sources and press run to see every step.</p>
				</div>
				{#if isStaff}
					<a href="/studio" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm sm:whitespace-nowrap text-center">Open workflow dashboard →</a>
				{/if}
			</div>
		</div>
	</div>
</div>
