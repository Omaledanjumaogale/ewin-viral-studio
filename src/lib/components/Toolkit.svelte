<script lang="ts">
	let { title = 'Option guide', summary = 'What these options mean and how to fill them in', open = false, children } = $props();
</script>

<details class="glass rounded-xl border border-[var(--color-line)] group" open={open}>
	<summary class="cursor-pointer list-none px-4 py-3 flex items-center justify-between gap-3 select-none">
		<span class="flex items-center gap-2 text-sm font-medium text-[#EAF5EE]">
			<span class="grid place-items-center h-5 w-5 rounded-full bg-[#0B8F45]/30 border border-[#36D65C]/40 text-[10px] text-[#36D65C]">i</span>
			{title}
		</span>
		<span class="text-xs text-[var(--color-muted)] hidden sm:inline">{summary}</span>
		<span class="text-[#36D65C] text-xs group-open:rotate-180 transition-transform">▾</span>
	</summary>
	<div class="px-4 pb-4 pt-1 text-sm text-[var(--color-muted)] space-y-2 border-t border-[var(--color-line)]/60">
		{@render children()}
	</div>
</details>
