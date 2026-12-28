<script lang="ts">
	import Scene3D from '#lib/components/Scene3D.svelte';
	import { franchisesList } from '#lib/state.svelte';
	import { page } from '$app/state';

	const isStaff = $derived(
		Boolean(
			page.data.user &&
				(page.data.user.role === 'super_admin' || page.data.user.role === 'staff')
		)
	);

	const steps = [
		{ n: '01', title: 'Add your source', text: 'Upload a video, audio, image or transcript, or register a permitted link. We read the real metadata, poster frame, waveform and text.' },
		{ n: '02', title: 'Pick your preferences', text: 'Choose objective, pipeline, franchise, brand, visual style, ratio, duration and variants from simple dropdowns.' },
		{ n: '03', title: 'Run the pipeline', text: 'One button runs rights checks, research, hook scoring, rendering, captions, QC and packaging in order.' },
		{ n: '04', title: 'Download the output', text: 'Preview each file, approve it, download files one by one, or export the complete ZIP package.' }
	];

	const pipeline = [
		['Validate brief', 'Checks the brief, selected sources, credits and preferences before any work starts.'],
		['Rights gate', 'Only sources marked "cleared" can be used. Blocked sources are listed with the reason.'],
		['Load sources', 'Reads real files, transcripts, poster frames and audio peaks from your browser storage.'],
		['Research & hooks', 'Extracts keywords, drafts story angles and ranks hook lines with a five-part score.'],
		['Render', 'Draws each variant on a canvas, saves PNG posters and records WebM video with MediaRecorder.'],
		['Captions & copy', 'Writes SRT, VTT and a Markdown copy pack from the same real run data.'],
		['Quality checks', 'Verifies every file exists and is not empty, then auto-approves or sends to review.'],
		['Package', 'Collects all files and the manifest into one downloadable ZIP.']
	];

	const faqs = [
		{
			q: 'Where do my files go?',
			a: 'Uploaded sources and rendered outputs stay in this browser (IndexedDB and local workspace state). Nothing is sent to a server in this build.'
		},
		{
			q: 'Do I need to click around different dashboards?',
			a: 'No. The whole production flow lives on one page from start to finish. The sidebar links jump to sections of that single workflow.'
		},
		{
			q: 'What happens to the sample data?',
			a: 'When you add your first real source or run your first real production, the sample sources, hooks, assets and campaigns are replaced by your own records.'
		},
		{
			q: 'Is the video output real?',
			a: 'Yes. The pipeline draws each frame on an HTML canvas and records a real WebM file in your browser. If a browser cannot record video, it still produces the poster, captions and copy and tells you what was skipped.'
		}
	];
</script>

<section class="relative overflow-hidden border-b border-[var(--color-line)]">
	<div class="absolute inset-0 opacity-40 pointer-events-none">
		<Scene3D />
	</div>
	<div class="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[#0B8F45]/25 blur-3xl pointer-events-none"></div>
	<div class="absolute top-20 right-0 h-96 w-96 rounded-full bg-[#F59A23]/10 blur-3xl pointer-events-none"></div>
	<div class="relative max-w-7xl mx-auto px-5 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28 grid lg:grid-cols-12 gap-10 items-center">
		<div class="lg:col-span-7">
			<div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs text-[#36D65C] mb-6">
				<span class="h-1.5 w-1.5 rounded-full bg-[#36D65C] pulse-glow"></span>
				E-WIN Project · AI-powered content intelligence &amp; production OS
			</div>
			<h1 class="font-display text-4xl sm:text-5xl xl:text-6xl font-bold leading-[1.05]">
				One idea in.<br />
				<span class="text-gradient">A ready-to-post package out.</span>
			</h1>
			<p class="mt-6 text-base sm:text-lg text-[var(--color-muted)] leading-relaxed max-w-2xl">
				E-WIN Viral Studio turns a topic, link or upload into real videos, posters, captions and copy packs.
				Add your sources once, choose your preferences from simple dropdowns, and let the pipeline run from
				start to finish on one screen.
			</p>
			<div class="mt-8 flex flex-wrap gap-3">
				{#if isStaff}
					<a href="/studio" class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm shadow-lg shadow-green-500/20 hover:opacity-90">
						Open the production dashboard →
					</a>
				{/if}
				<a href="/guide" class="px-6 py-3 rounded-xl glass text-sm hover:bg-white/5">See how every section works</a>
			</div>
			<div class="mt-8 flex flex-wrap gap-2 text-xs">
				<span class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)]">One-screen workflow</span>
				<span class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)]">Real canvas rendering</span>
				<span class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)]">Rights-aware</span>
				<span class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)]">Inline option guides</span>
				<span class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)]">Works on mobile &amp; desktop</span>
			</div>
		</div>

		<div class="lg:col-span-5">
			<div class="glass-strong rounded-2xl p-5 sm:p-6 neon floaty">
				<div class="flex items-center justify-between mb-4">
					<div>
						<div class="text-[11px] uppercase tracking-widest text-[var(--color-muted)]">Single dashboard</div>
						<div class="font-display font-semibold text-lg">Production flow</div>
					</div>
					<span class="text-[11px] px-2 py-1 rounded-full bg-[#0B8F45]/25 border border-[#36D65C]/40 text-[#36D65C]">6 linked sections</span>
				</div>
				<ol class="space-y-2.5 text-sm">
					{#each ['Source library — add or tick cleared sources', 'Production settings — pick preferences', 'Run pipeline — live steps and progress', 'Outputs — preview and download files', 'Publish — schedule and approval queue', 'Insights — live counts, skills and history'] as item, i}
						<li class="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 border border-[var(--color-line)]">
							<span class="font-mono text-xs text-[#36D65C] w-6">0{i + 1}</span>
							<span class="flex-1">{item}</span>
							<span class="text-[#36D65C]">→</span>
						</li>
					{/each}
				</ol>
				<div class="mt-4 p-3 rounded-xl bg-[#07110C]/70 border border-[var(--color-line)] text-xs text-[var(--color-muted)] flex items-start gap-2">
					<span class="text-[#F59A23]">✦</span>
					<span>Every section has an inline guide that explains each dropdown option and shows example inputs.</span>
				</div>
			</div>
		</div>
	</div>
</section>

<section class="max-w-7xl mx-auto px-5 lg:px-8 py-16 lg:py-20">
	<div class="max-w-2xl">
		<div class="text-xs uppercase tracking-widest text-[#36D65C] mb-3">From start to finish</div>
		<h2 class="font-display text-3xl sm:text-4xl font-bold">Four moves, zero dashboard hopping.</h2>
		<p class="mt-3 text-sm text-[var(--color-muted)]">The whole workflow is organised in the order you work, with numbered sections on one page.</p>
	</div>
	<div class="mt-10 grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
		{#each steps as step}
			<div class="glass rounded-2xl p-5 perspective-card">
				<div class="font-mono text-xs text-[#F59A23]">{step.n}</div>
				<h3 class="font-display font-semibold text-lg mt-2">{step.title}</h3>
				<p class="text-sm text-[var(--color-muted)] mt-2 leading-relaxed">{step.text}</p>
			</div>
		{/each}
	</div>
</section>

<section class="border-y border-[var(--color-line)] bg-[#07110C]/50">
	<div class="max-w-7xl mx-auto px-5 lg:px-8 py-16 lg:py-20 grid lg:grid-cols-2 gap-10 items-center">
		<div>
			<div class="text-xs uppercase tracking-widest text-[#F59A23] mb-3">End-to-end production pipelines</div>
			<h2 class="font-display text-3xl sm:text-4xl font-bold leading-tight">A pipeline you can watch, step by step.</h2>
			<p class="mt-4 text-sm text-[var(--color-muted)] leading-relaxed">
				When you press run, the pipeline shows each step as it happens. No hidden spinner: you see what it validates,
				which sources pass the rights gate, what it renders, and what failed if anything did.
			</p>
			<div class="mt-6 grid sm:grid-cols-2 gap-2.5">
				{#each pipeline as [name, desc]}
					<div class="p-3 rounded-xl bg-white/5 border border-[var(--color-line)]">
						<div class="text-sm font-medium text-[#EAF5EE]">{name}</div>
						<div class="text-xs text-[var(--color-muted)] mt-1">{desc}</div>
					</div>
				{/each}
			</div>
			{#if isStaff}
				<a href="/studio#run" class="inline-flex mt-6 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Run a production</a>
			{/if}
		</div>
		<figure class="glass rounded-2xl p-3 sm:p-4">
			<img
				src="/images/architecture.webp"
				alt="E-WIN Viral Studio architecture overview: skills-driven pipeline, creative templates, E-WIN dashboard and ecosystem integrations"
				width="1200"
				height="1313"
				loading="lazy"
				class="rounded-xl w-full h-auto"
			/>
			<figcaption class="text-xs text-[var(--color-muted)] px-2 pt-3 pb-1">
				<strong class="text-[#EAF5EE]">Architecture reference:</strong> discovery, analysis, creative skills, editing and publishing
				work as reusable skills that feed one pipeline and connect to the wider E-WIN ecosystem.
			</figcaption>
		</figure>
	</div>
</section>

<section class="max-w-7xl mx-auto px-5 lg:px-8 py-16 lg:py-20 grid lg:grid-cols-2 gap-10 items-center">
	<figure class="glass rounded-2xl p-3 sm:p-4 order-2 lg:order-1">
		<img
			src="/images/creative-output.webp"
			alt="E-WIN Viral Studio creative output reference: sample poster styles, content franchises, skills library and visual identity templates"
			width="1200"
			height="1282"
			loading="lazy"
			class="rounded-xl w-full h-auto"
		/>
		<figcaption class="text-xs text-[var(--color-muted)] px-2 pt-3 pb-1">
			<strong class="text-[#EAF5EE]">Creative output reference:</strong> one topic becomes several poster and video styles, each
			with its own hook, ratio, brand presence and call to action. The studio renders these styles as real image and video files.
		</figcaption>
	</figure>
	<div class="order-1 lg:order-2">
		<div class="text-xs uppercase tracking-widest text-[#36D65C] mb-3">Sample creative output</div>
		<h2 class="font-display text-3xl sm:text-4xl font-bold leading-tight">One topic. Multiple styles. Real files.</h2>
		<p class="mt-4 text-sm text-[var(--color-muted)] leading-relaxed">
			Choose a visual family, brand presence level, aspect ratio and number of variants. The studio combines your brief,
			top-scoring hooks and any uploaded media frame into poster PNGs and recorded WebM videos. Captions and copy are written
			from the same run, so every file matches the others.
		</p>
		<div class="mt-6 grid sm:grid-cols-2 gap-3 text-sm">
			<div class="p-3.5 rounded-xl glass"><div class="font-medium">Poster &amp; thumbnail PNG</div><div class="text-xs text-[var(--color-muted)] mt-1">Every requested ratio, sized for its platform.</div></div>
			<div class="p-3.5 rounded-xl glass"><div class="font-medium">Video WebM</div><div class="text-xs text-[var(--color-muted)] mt-1">Animated hook, captions, brand and progress bar.</div></div>
			<div class="p-3.5 rounded-xl glass"><div class="font-medium">SRT &amp; VTT captions</div><div class="text-xs text-[var(--color-muted)] mt-1">Timed to the selected duration.</div></div>
			<div class="p-3.5 rounded-xl glass"><div class="font-medium">Markdown copy pack</div><div class="text-xs text-[var(--color-muted)] mt-1">Titles, description, hashtags, hooks and sources.</div></div>
		</div>
		{#if isStaff}
			<a href="/studio#outputs" class="inline-flex mt-6 text-sm text-[#36D65C] hover:underline">See the outputs section →</a>
		{/if}
	</div>
</section>

<section class="border-y border-[var(--color-line)] bg-[#07110C]/50">
	<div class="max-w-7xl mx-auto px-5 lg:px-8 py-16 lg:py-20">
		<div class="max-w-2xl">
			<div class="text-xs uppercase tracking-widest text-[#F59A23] mb-3">Beginner-friendly by design</div>
			<h2 class="font-display text-3xl sm:text-4xl font-bold">Inline toolkits explain every choice.</h2>
			<p class="mt-3 text-sm text-[var(--color-muted)]">You never have to guess what a dropdown means. Each section opens with a plain-language guide and real example inputs.</p>
		</div>
		<div class="mt-10 grid md:grid-cols-3 gap-4">
			<div class="glass rounded-2xl p-5">
				<div class="text-2xl">🔎</div>
				<h3 class="font-display font-semibold text-lg mt-2">What does this option do?</h3>
				<p class="text-sm text-[var(--color-muted)] mt-2">Every dropdown, toggle and field has a short explanation next to it, written for first-time users.</p>
			</div>
			<div class="glass rounded-2xl p-5">
				<div class="text-2xl">✍️</div>
				<h3 class="font-display font-semibold text-lg mt-2">What should I type here?</h3>
				<p class="text-sm text-[var(--color-muted)] mt-2">Example briefs, CTA lines, captions and source links show exactly what a good input looks like. Click an example to fill the field.</p>
			</div>
			<div class="glass rounded-2xl p-5">
				<div class="text-2xl">🛡️</div>
				<h3 class="font-display font-semibold text-lg mt-2">Why was my source blocked?</h3>
				<p class="text-sm text-[var(--color-muted)] mt-2">The rights gate tells you which source is blocked, its current status and what to change. Only cleared sources are used.</p>
			</div>
		</div>
		<div class="mt-8 flex flex-wrap gap-3">
			<a href="/guide" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Read the full how-to guide</a>
			{#if isStaff}
				<a href="/studio#settings" class="px-5 py-2.5 rounded-xl glass text-sm hover:bg-white/5">Open production settings</a>
			{/if}
		</div>
	</div>
</section>

<section class="max-w-7xl mx-auto px-5 lg:px-8 py-16 lg:py-20">
	<div class="grid lg:grid-cols-3 gap-10">
		<div>
			<div class="text-xs uppercase tracking-widest text-[#36D65C] mb-3">No placeholders</div>
			<h2 class="font-display text-3xl font-bold leading-tight">Real processing in the browser.</h2>
			<p class="mt-3 text-sm text-[var(--color-muted)] leading-relaxed">
				The workspace uses your actual files and state. When a live backend is connected later, the same sections read that data
				instead of local state - no screens to rebuild.
			</p>
		</div>
		<div class="lg:col-span-2 grid sm:grid-cols-2 gap-4">
			<div class="glass rounded-2xl p-5"><h3 class="font-display font-semibold">Real media reading</h3><p class="text-sm text-[var(--color-muted)] mt-2">Uploaded files are probed for duration, dimensions, a poster frame, audio waveform peaks and transcript text.</p></div>
			<div class="glass rounded-2xl p-5"><h3 class="font-display font-semibold">Live state everywhere</h3><p class="text-sm text-[var(--color-muted)] mt-2">Counts, charts, hook scores and skill usage come from the current workspace, not hard-coded numbers.</p></div>
			<div class="glass rounded-2xl p-5"><h3 class="font-display font-semibold">Traceable exports</h3><p class="text-sm text-[var(--color-muted)] mt-2">Each ZIP includes the media files, manifest, source attributions, rights summary and production stages.</p></div>
			<div class="glass rounded-2xl p-5"><h3 class="font-display font-semibold">Protected admin console</h3><p class="text-sm text-[var(--color-muted)] mt-2">Roles, organizations, brands, quotas, governance policies and the audit log sit behind a signed super admin session.</p></div>
		</div>
	</div>

	<div class="mt-16">
		<div class="text-xs uppercase tracking-widest text-[#F59A23] mb-3">Content franchises</div>
		<h2 class="font-display text-2xl sm:text-3xl font-bold">Built around the E-WIN franchises.</h2>
		<div class="mt-5 flex flex-wrap gap-2">
			{#each franchisesList as f}
				<span class="px-3 py-1.5 rounded-full bg-white/5 border border-[var(--color-line)] text-sm text-[var(--color-muted)]">{f}</span>
			{/each}
		</div>
	</div>

	<div class="mt-16">
		<div class="text-xs uppercase tracking-widest text-[#36D65C] mb-3">Common questions</div>
		<h2 class="font-display text-2xl sm:text-3xl font-bold">Before you start.</h2>
		<div class="mt-5 grid md:grid-cols-2 gap-4">
			{#each faqs as item}
				<details class="glass rounded-2xl p-5">
					<summary class="cursor-pointer font-medium text-sm">{item.q}</summary>
					<p class="text-sm text-[var(--color-muted)] mt-3 leading-relaxed">{item.a}</p>
				</details>
			{/each}
		</div>
	</div>
</section>

<section class="border-t border-[var(--color-line)] bg-gradient-to-br from-[#073B25]/60 via-[#07110C] to-[#07110C]">
	<div class="max-w-7xl mx-auto px-5 lg:px-8 py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
		<div>
			<div class="text-xs uppercase tracking-widest text-[#36D65C] mb-2">Learning &amp; Working to Earn Without Worries</div>
			<h2 class="font-display text-3xl sm:text-4xl font-bold">Ready to make your first package?</h2>
			<p class="text-sm text-[var(--color-muted)] mt-2 max-w-xl">Start with the sample sources to see the flow, then add your own file or link. Your first real source replaces the samples automatically.</p>
		</div>
		<div class="flex flex-wrap gap-3">
			{#if isStaff}
				<a href="/studio" class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0B8F45] to-[#36D65C] text-[#07110C] font-semibold text-sm hover:opacity-90">Start producing →</a>
			{/if}
			<a href="/guide" class="px-6 py-3 rounded-xl glass text-sm hover:bg-white/5">Read the guide</a>
		</div>
	</div>
</section>
