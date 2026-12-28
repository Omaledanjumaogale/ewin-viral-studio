<script lang="ts">
	import { page } from '$app/state';
	const isStaff = $derived(
		Boolean(
			page.data.user &&
				(page.data.user.role === 'super_admin' || page.data.user.role === 'staff')
		)
	);
	const toc = [
		{ href: '#start', label: 'Start here' },
		{ href: '#dashboard', label: 'Open the workspace' },
		{ href: '#sources', label: '01 · Source library' },
		{ href: '#settings', label: '02 · Production settings' },
		{ href: '#run', label: '03 · Run the pipeline' },
		{ href: '#outputs', label: '04 · Outputs & download' },
		{ href: '#publish', label: '05 · Publish & schedule' },
		{ href: '#insights', label: '06 · Insights & skills' },
		{ href: '#library', label: 'Content library' },
		{ href: '#brands', label: 'Brands & share links' },
		{ href: '#wallet', label: 'Wallet, payments & currency' },
		{ href: '#passport', label: 'Skill Passport' },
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
		['Campaign title', 'Optional. Used in filenames and the ZIP name. Leave blank to use the first hook.', 'Product launch — main campaign'],
		['Brief', 'What the content should say, who it is for and what action you want. 1–3 sentences.', 'Describe the topic, angle, audience and goal in your own words.'],
		['Objective', 'The shape of the result. Also helps Auto pick the pipeline.', 'Short-form video campaign'],
		['Pipeline', 'Auto picks the best route from selected sources and objective. Pick A–G to force a route.', 'Auto — pick the best pipeline'],
		['Franchise / series', 'The series label shown in the output and the copy.', 'Your series name'],
		['Audience', 'Who the post is for. The research angles and descriptions use it.', 'Your target audience'],
		['Brand profile', 'Which brand appears on the output. Add brands in the seller workspace or admin console.', 'Your brand'],
		['Visual family', 'The look and layout tone of the poster and video.', 'Cinematic documentary'],
		['Brand presence', 'How strong the brand label is on the frame.', 'Balanced brand'],
		['Aspect ratio', '9:16 for Reels/Shorts/TikTok, 1:1 for feed posts, 16:9 for YouTube and slides.', '9:16'],
		['Video length', '6, 10, 15 or 20 seconds. Recording takes about this long per variant because it captures in real time.', '6 seconds'],
		['Variants', '1–3 versions with different hooks, palettes and ratios.', '2'],
		['Hooks to keep', 'How many ranked hook lines to keep from the brief and transcripts.', '3'],
		['Call to action', 'The action line drawn on the video and written in the copy.', 'Your call to action'],
		['Destination', 'The destination named in the copy pack description.', 'Your website or landing page'],
		['Autonomy level', 'How much the system prepares on its own. Publishing still follows policy.', 'Level 2 — Autonomous preparation'],
		['Burn captions on video', 'Draws the hook and angle lines over the video, and still writes SRT/VTT files.', 'On'],
		['Show brand identifier', 'Draws the EW badge, brand name and franchise label.', 'On'],
		['Auto-approve passed outputs', 'Passing files become approved right away so you can download them immediately.', 'On'],
		['Auto-queue for publishing', 'After a passed run, queue the primary asset for a connected platform. Requires external publishing permission.', 'Off']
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
					This guide walks through the full creator flow: open your workspace, add sources, set the brief, run the pipeline,
					download outputs and publish. It also covers the content library, marketplace brands, wallet and currency, and your E-WIN Skill Passport.
					Follow it from top to bottom for your first production.
				</p>
				{#if isStaff}
					<div class="mt-5 flex flex-wrap gap-2 text-xs">
						<a href="/studio" class="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold">Open the workflow dashboard</a>
						<a href="/studio#sources" class="px-4 py-2 rounded-xl glass hover:bg-white/5">Jump to sources</a>
					</div>
				{/if}
			</div>

			<!-- START -->
			<section id="start" class="scroll-mt-24 mb-10 glass-strong rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Start here</h2>
				<div class="mt-4 grid md:grid-cols-2 gap-4 text-sm">
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<h3 class="font-display font-semibold">Create your account</h3>
						<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
							<li>Open <a href="/signup" class="text-[#36D65C] hover:underline">Sign up</a> and pick your account type: client, creator / business, or E-WIN staff.</li>
							<li>Select your country. Payments use Naira in Nigeria and US Dollars outside Nigeria.</li>
							<li>Clients join free. Creators / businesses subscribe monthly: ₦10,000 in Nigeria or $10 outside Nigeria.</li>
							<li>Sign in at <a href="/login" class="text-[#36D65C] hover:underline">Login</a>. Link your E-WIN Hub user ID in <a href="/settings" class="text-[#36D65C] hover:underline">Settings</a>.</li>
						</ol>
					</div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<h3 class="font-display font-semibold">Your workspace</h3>
						<p class="mt-2 text-[var(--color-muted)]">Your dashboard at <a href="/workspace" class="text-[#36D65C] hover:underline">My workspace</a> shows your account, brands, marketplace orders, generated content and Skill Passport. Your account is tied to your unique Viral Studio user ID and your linked E-WIN Hub ID.</p>
						<p class="mt-2 text-[var(--color-muted)]">Uploaded media and rendered files live in this browser on this device. Run metadata and generated content are saved to your account in the cloud when you are signed in.</p>
					</div>
				</div>
			</section>

			<!-- DASHBOARD -->
			<section id="dashboard" class="scroll-mt-24 mb-10">
				<h2 class="font-display text-2xl font-bold">Open the workspace</h2>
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
				<p class="text-sm text-[var(--color-muted)] mt-2">You add sources in the two forms at the top of section 01. The table below lists every source with a "Use" tick box, a rights dropdown and transcript tools. Any source with content opens in the <strong>Content reader &amp; editor</strong> below the table.</p>
				<div class="mt-4 grid md:grid-cols-2 gap-4 text-sm">
					<div>
						<h3 class="font-display font-semibold">Read, assess &amp; repurpose a link</h3>
						<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
							<li>Type the full URL in the <strong>Content URL</strong> field. It must start with <code>https://</code>.</li>
							<li>Pick the platform hint (YouTube, TikTok, Instagram, X, Web or Podcast) and the rights status. Change rights to <code>cleared</code> only when you have permission.</li>
							<li>Press <strong>Fetch, analyse &amp; edit</strong>. YouTube captions, readable article text and direct media links are fetched automatically. If captions are missing, readable audio is sent to Whisper; otherwise upload the file.</li>
							<li>The result opens in the reader: assessment counts, summary, keywords, Markdown, script, edited transcript and scored hooks. The source is added and ticked automatically.</li>
						</ol>
					</div>
					<div>
						<h3 class="font-display font-semibold">Upload owned or licensed media</h3>
						<ol class="list-decimal pl-4 mt-2 space-y-1.5 text-[var(--color-muted)]">
							<li>Choose the rights basis first: "I own it / I have a licence (cleared)", "I need to confirm permission", "Licensed library file" or "Restricted".</li>
							<li>Click the file field and pick one file. Accepted: video, audio, image, <code>.txt</code>, <code>.md</code>, <code>.srt</code>, <code>.vtt</code>, <code>.json</code>.</li>
							<li>Video and audio files are transcribed automatically with Workers AI Whisper (up to about 12 minutes per file) after the browser extracts a 16 kHz audio track. The file gets a poster frame, waveform peaks and a full transcript.</li>
							<li>Caption files become clean timed transcript segments, Markdown, script, SRT and VTT without needing speech recognition.</li>
							<li>Use <strong>Read / edit</strong> to open a source, or <strong>Quick edit</strong> to paste a transcript in the row.</li>
						</ol>
					</div>
				</div>
				<div class="mt-4 p-3 rounded-xl bg-white/5 border border-[var(--color-line)] text-sm">
					<h3 class="font-display font-semibold">Content reader &amp; editor</h3>
					<p class="mt-2 text-xs text-[var(--color-muted)]">Open any source with <strong>Read / edit</strong>. The reader shows words, sentences, reading time, speaking pace, questions, hook count, a summary and keywords. Switch between <strong>Markdown</strong>, <strong>Script</strong>, <strong>Transcript</strong> and <strong>Hooks</strong>. Edit Markdown, script or transcript, then press <strong>Save &amp; re-analyse</strong> to refresh the assessment, regenerate Markdown/script where needed and add new hook candidates. Copy or download Markdown (.md), script (.md), transcript (.txt), captions (.srt/.vtt), add hooks to the Hook lab, or press <strong>Use as production brief</strong> to load the source summary, hooks and topics into section 02 and select the source for the next run.</p>
				</div>
				<div class="mt-4">
					<h3 class="font-display font-semibold text-sm">What each rights status means</h3>
					<div class="hidden sm:block mt-2 overflow-x-auto">
						<table class="w-full text-xs sm:text-sm">
							<thead class="text-[var(--color-muted)]"><tr><th class="text-left py-2 pr-4">Status</th><th class="text-left py-2 pr-4">Meaning</th><th class="text-left py-2">Notes</th></tr></thead>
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
								<p class="mt-1 text-[var(--color-muted)]"><strong class="text-[#EAF5EE]">Notes:</strong> {row[2]}</p>
							</div>
						{/each}
					</div>
				</div>
				<div class="mt-4 p-3 rounded-xl bg-[#07110C]/70 border border-[var(--color-line)] text-xs text-[var(--color-muted)]">
					<strong class="text-[#EAF5EE]">Clean workspace:</strong> your production workspace starts empty, with no sample or example records. Add your own sources or upload a permitted link to begin. Every source you add is listed only in your workspace.
				</div>
			</section>

			<!-- SETTINGS -->
			<section id="settings" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 02</div>
				<h2 class="font-display text-2xl font-bold mt-1">Production settings — every field explained</h2>
				<p class="text-sm text-[var(--color-muted)] mt-2">Fill in section 02 once per production. All values are saved in this browser as you change them. The table shows what each field does and the kind of input to write.</p>
				<div class="hidden md:block mt-4 overflow-x-auto">
					<table class="w-full text-xs sm:text-sm min-w-[640px]">
						<thead class="text-[var(--color-muted)]"><tr><th class="text-left py-2 pr-4">Field</th><th class="text-left py-2 pr-4">What it means</th><th class="text-left py-2">Input type</th></tr></thead>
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
							<p class="mt-1 text-[var(--color-muted)]"><strong class="text-[#36D65C]">Input type:</strong> {row[2]}</p>
						</div>
					{/each}
				</div>
				<div class="mt-4">
					<h3 class="font-display font-semibold text-sm">Which pipeline should I choose?</h3>
					<div class="mt-2 grid sm:grid-cols-2 gap-2 text-xs">
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">Auto</strong> — picks from your selected sources and objective. Best for a first run.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">A · Topic → Campaign</strong> — builds a full campaign and assets from the brief alone.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">B · Link / upload → Assets</strong> — turns your selected media and transcripts into ready assets.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">C · Multi-source editorial</strong> — combines several sources into one editorial package.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">D · Batch variations</strong> — makes several variants from the same brief.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">E · Audio → Content</strong> — turns audio or podcast sources into clips and captions.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">F · Film editorial</strong> — edits long video into short editorial pieces.</div>
						<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#36D65C]">G · Repackaging</strong> — reworks an existing approved asset into a new format.</div>
					</div>
				</div>
			</section>

			<!-- RUN -->
			<section id="run" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 03</div>
				<h2 class="font-display text-2xl font-bold mt-1">Run the pipeline</h2>
				<ol class="list-decimal pl-4 mt-3 space-y-1.5 text-sm text-[var(--color-muted)]">
					<li>Check the section 03 summary: selected sources, cleared sources, pipeline and brief length.</li>
					<li>Press <strong>Run automated production</strong>. A progress bar shows the current step. Keep the tab open while it renders.</li>
					<li>When the run finishes, a popup confirms the number of files. Each finished run is saved to your Content library with its campaign name.</li>
					<li>If a run stops, read the error under the button, fix the source or brief and run again.</li>
				</ol>
			</section>

			<!-- OUTPUTS -->
			<section id="outputs" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 04</div>
				<h2 class="font-display text-2xl font-bold mt-1">Outputs &amp; download</h2>
				<div class="mt-3 space-y-2 text-sm text-[var(--color-muted)]">
					<p>Each output is a real file with a preview card. The list shows the name, type, format, hook and status.</p>
					<p><strong class="text-[#EAF5EE]">Approve</strong> a file to clear it for export and publishing. You can also reject it or send it back to review.</p>
					<p>Use <strong>Download</strong> on a card for one file, or <strong>Download complete package (ZIP)</strong> for every output plus manifest, rights summary and source list.</p>
					<p>After each production, the run is also stored in the <a href="/content" class="text-[#36D65C] hover:underline">Content library</a> so you can reuse it or delete it later.</p>
				</div>
			</section>

			<!-- PUBLISH -->
			<section id="publish" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 05</div>
				<h2 class="font-display text-2xl font-bold mt-1">Publish &amp; schedule</h2>
				<ol class="list-decimal pl-4 mt-3 space-y-1.5 text-sm text-[var(--color-muted)]">
					<li>Pick an approved asset, a connected platform and when to post.</li>
					<li>Press <strong>Queue post</strong>. If approval is required, the post waits for approval before it is scheduled.</li>
					<li>Download the publish kit for captions, hashtags and the planned time. Attach the media file from section 04 when you post.</li>
					<li>Turn a platform connection on or off in the Publish section. External posting still depends on workspace policy.</li>
				</ol>
			</section>

			<!-- INSIGHTS -->
			<section id="insights" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<div class="text-xs font-mono text-[#36D65C]">SECTION 06</div>
				<h2 class="font-display text-2xl font-bold mt-1">Insights &amp; skills</h2>
				<div class="mt-3 space-y-2 text-sm text-[var(--color-muted)]">
					<p>Section 06 shows live counts for campaigns, assets, approvals, skills usage and recent runs. Hook scores rank candidates from 0 to 1 on curiosity, clarity, surprise, relevance and context. They guide your choice; they do not guarantee reach.</p>
					<p>Your skills usage also feeds the <a href="/passport" class="text-[#36D65C] hover:underline">E-WIN Skill Passport</a>, linked to your user ID and workspace.</p>
				</div>
			</section>

			<!-- CONTENT LIBRARY -->
			<section id="library" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Content library</h2>
				<p class="mt-2 text-sm text-[var(--color-muted)]">Open <a href="/content" class="text-[#36D65C] hover:underline">Content library</a> from the sidebar. The page stores the content you generate:</p>
				<ul class="mt-3 space-y-1.5 list-disc pl-4 text-sm text-[var(--color-muted)]">
					<li>Production outputs saved from your studio runs.</li>
					<li>Brand content packs delivered for marketplace orders.</li>
					<li>Files kept in this browser's workspace store.</li>
				</ul>
				<p class="mt-3 text-sm text-[var(--color-muted)]">Use <strong>Reuse</strong> to load an item into the studio brief and run it again, <strong>Copy</strong> to copy its text, or <strong>Delete</strong> to remove it from your library. Super admins see content from every user in the admin console Content library tab.</p>
			</section>

			<!-- BRANDS -->
			<section id="brands" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Brands &amp; share links</h2>
				<div class="mt-3 space-y-2 text-sm text-[var(--color-muted)]">
					<p>Creators and businesses can publish several brands. Open <a href="/sell" class="text-[#36D65C] hover:underline">Seller workspace</a>, create a brand, upload material, add offers and set prices. A monthly subscription is required: ₦10,000 in Nigeria or $10 outside Nigeria.</p>
					<p>Each brand has a public page at <code class="text-[#36D65C]">/marketplace/brand/&lt;id&gt;</code>. Press <strong>Copy share link</strong> or <strong>Share on WhatsApp</strong> to send it to a client. The link includes your account reference and leads the client to your brand offers.</p>
					<p>A client can open the link, sign in or sign up, sign the MOU and pay. The order produces a content pack in the creator's Content library and marketplace deliverables.</p>
					<p>Brands, orders, wallet and content remain linked to your Viral Studio user ID and your E-WIN Hub user ID (when linked in Settings).</p>
				</div>
			</section>

			<!-- WALLET -->
			<section id="wallet" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Wallet, payments &amp; currency</h2>
				<div class="mt-3 space-y-2 text-sm text-[var(--color-muted)]">
					<p>Open <a href="/withdraw" class="text-[#36D65C] hover:underline">Wallet &amp; withdrawals</a> to see your balance, ledger and withdrawal requests. Clients pay into escrow; on approval, 75% goes to the creator and 25% is platform commission.</p>
					<p>Set your country in <a href="/settings" class="text-[#36D65C] hover:underline">Settings</a> or at signup. Nigeria uses Naira (₦). Every other country uses US Dollars ($). The display rate is $1 = ₦1,600.</p>
					<p>Withdrawal requests are recorded against your account. Open the central <a href="https://ewinproject.org/wallet" target="_blank" rel="noreferrer" class="text-[#36D65C] hover:underline">E-WIN Hub wallet ↗</a> to use the central wallet. Your hub link status appears on the Wallet page and in your Skill Passport.</p>
				</div>
			</section>

			<!-- PASSPORT -->
			<section id="passport" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Skill Passport</h2>
				<div class="mt-3 space-y-2 text-sm text-[var(--color-muted)]">
					<p>Open <a href="/passport" class="text-[#36D65C] hover:underline">Skill Passport</a> to view your profile, unique user ID, E-WIN Hub link, billing currency and workspace totals: campaigns, generated content, brands, orders and skills usage.</p>
					<p>Use the passport to share your creator profile and to verify that your workspace is connected to the E-WIN ecosystem. Open the central <a href="https://ewinproject.org/passport" target="_blank" rel="noreferrer" class="text-[#36D65C] hover:underline">E-WIN Hub passport ↗</a> for central records.</p>
				</div>
			</section>

			<!-- TROUBLESHOOTING -->
			<section id="troubleshooting" class="scroll-mt-24 mb-10 glass rounded-2xl p-5 sm:p-6">
				<h2 class="font-display text-2xl font-bold">Troubleshooting</h2>
				<div class="mt-3 grid md:grid-cols-2 gap-3 text-sm">
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#EAF5EE]">The run button is disabled.</strong><p class="mt-1 text-[var(--color-muted)]">Check that a source is ticked and cleared, the brief has at least 8 characters, and a run is not already in progress.</p></div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#EAF5EE]">A source is blocked by rights.</strong><p class="mt-1 text-[var(--color-muted)]">Open its rights dropdown and keep it <code>cleared</code> only when you have permission. Pending, restricted, unknown and expired sources do not enter production.</p></div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#EAF5EE]">A download says the file is not in this browser.</strong><p class="mt-1 text-[var(--color-muted)]">Rendered media lives in this browser's storage. Run the pipeline again on this device to rebuild the file.</p></div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#EAF5EE]">A brand page is not public.</strong><p class="mt-1 text-[var(--color-muted)]">Make sure the brand is published in the seller workspace, the offer is published, and your monthly subscription is active.</p></div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#EAF5EE]">I see no content in the library.</strong><p class="mt-1 text-[var(--color-muted)]">Run a production while signed in, or request a brand pack from the marketplace. Refresh the page after a new run.</p></div>
					<div class="p-4 rounded-xl bg-white/5 border border-[var(--color-line)]"><strong class="text-[#EAF5EE]">My currency is wrong.</strong><p class="mt-1 text-[var(--color-muted)]">Change your country in Settings. Nigeria is NGN; other countries are USD.</p></div>
				</div>
			</section>
		</div>
	</div>
</div>
