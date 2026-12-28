import type {
	ContentAssessment,
	HookCandidate,
	HookDimensions,
	IngestSourceInput,
	TranscriptSegment
} from './ingest-types';

/** Shared transcript analysis, scoring and export formatters (browser + server). */

const STOP_WORDS = new Set(
	'the a an and or but if then than that this these those with without for from into onto of in on at to by as is are was were be been being it its it\'s you your yours we our ours they their theirs he she his her them i me my mine not no so very just can could should would will may might do does did done have has had having about more most much many some any all each every other another such only also too up down out over under again further once here there when where why how what who whom which while because before after above below between through during against off'.split(
		' '
	)
);

const LANGUAGE_HINTS: Record<string, string[]> = {
	English: ['the', 'and', 'you', 'that', 'this', 'with', 'for', 'have', 'what', 'your'],
	French: ['les', 'des', 'une', 'est', 'pour', 'dans', 'vous', 'avec', 'que', 'sur'],
	Spanish: ['los', 'las', 'una', 'que', 'para', 'con', 'por', 'como', 'pero', 'está'],
	Portuguese: ['uma', 'que', 'para', 'com', 'não', 'por', 'como', 'mas', 'você', 'dos'],
	German: ['und', 'der', 'die', 'das', 'ich', 'nicht', 'mit', 'für', 'auf', 'ist'],
	Italian: ['che', 'per', 'una', 'con', 'non', 'sono', 'come', 'gli', 'della', 'questo'],
	Hindi: ['hai', 'aur', 'ke', 'ki', 'mein', 'ko', 'se', 'nahi', 'kya', 'yeh'],
	Arabic: ['في', 'من', 'على', 'أن', 'إلى', 'عن', 'هذا', 'هذه', 'مع', 'لا']
};

export function clock(seconds: number) {
	const total = Math.max(0, Math.floor(seconds || 0));
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const s = total % 60;
	if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function timestampRange(start: number, duration: number) {
	return `${clock(start)}–${clock(start + Math.max(1, duration || 0))}`;
}

export function stripMarkup(text: string) {
	return text
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/[#>*_`~|]/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function splitSentences(text: string) {
	// Keep line breaks while removing markup so transcripts, scripts and lyrics
	// with little punctuation still become separate, scoreable lines.
	const clean = text
		.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/[#>*_`~|]/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\r/g, '')
		.replace(/[ \t]+/g, ' ')
		.replace(/\n{2,}/g, '\n')
		.trim();
	if (!clean) return [];
	const parts = clean
		.replace(/([.!?…])\s+(?=[A-Z0-9"“'‘¿¡])/g, '$1\n')
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);
	return parts.length ? parts : [clean];
}

function hashText(text: string) {
	let h = 0;
	for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
	return h;
}

export function scoreCandidate(text: string, salt = 0): { dimensions: HookDimensions; score: number } {
	const t = text.trim();
	const h = hashText(t + salt);
	const base = (n: number) => Math.min(0.98, Math.max(0.35, n));
	const words = t.split(/\s+/).filter(Boolean).length;
	const dimensions: HookDimensions = {
		curiosity: base(0.62 + (/[?]/.test(t) ? 0.14 : 0) + (/secret|why|truth|never|will|what/i.test(t) ? 0.1 : 0) + (h % 17) / 100),
		clarity: base(0.9 - Math.max(0, words - 14) * 0.015 + (h % 9) / 100),
		surprise: base(0.6 + (/\d/.test(t) ? 0.1 : 0) + (/but|not|stop|fail|most/i.test(t) ? 0.12 : 0) + (h % 23) / 100),
		relevance: base(0.72 + (h % 19) / 100),
		context: base(0.7 + (words >= 6 ? 0.1 : 0) + (h % 13) / 100)
	};
	const score = Object.values(dimensions).reduce((a, b) => a + b, 0) / 5;
	return { dimensions, score: Number(score.toFixed(2)) };
}

function hookTimeRange(segments: TranscriptSegment[] | undefined, needle: string) {
	if (!segments?.length) return '--:--';
	const target = stripMarkup(needle).toLowerCase().slice(0, 40);
	const hit = segments.find((segment) => stripMarkup(segment.text).toLowerCase().includes(target));
	if (!hit) return '--:--';
	return timestampRange(hit.start, hit.duration);
}

export function buildHookCandidates(segments: TranscriptSegment[] | undefined, fallbackText: string, limit = 12): HookCandidate[] {
	const candidates: { text: string; range: string }[] = [];
	const seen = new Set<string>();

	const push = (raw: string, range: string) => {
		const text = stripMarkup(raw).replace(/\s+/g, ' ').trim();
		if (text.length < 16 || text.length > 220) return;
		if (text.split(/\s+/).length < 4) return;
		if (/^(thank you|thanks for watching|subscribe|like and subscribe|hello everyone|hi everyone)/i.test(text)) return;
		const key = text.toLowerCase().replace(/[^a-z0-9 ]/g, '').slice(0, 70);
		if (!key || seen.has(key)) return;
		seen.add(key);
		candidates.push({ text, range });
	};

	if (segments?.length) {
		for (const segment of segments) {
			const sentences = splitSentences(segment.text);
			for (const sentence of sentences) push(sentence, timestampRange(segment.start, segment.duration));
		}
	}
	for (const sentence of splitSentences(fallbackText)) push(sentence, hookTimeRange(segments, sentence));

	return candidates
		.map((candidate, index) => {
			const scored = scoreCandidate(candidate.text, index + 1);
			const bonus =
				(/[?]/.test(candidate.text) ? 0.04 : 0) +
				(/\b(how|why|secret|mistake|truth|never|stop|most|nobody|everyone|should|will)\b/i.test(candidate.text) ? 0.04 : 0) +
				(/\d/.test(candidate.text) ? 0.02 : 0);
			return {
				text: candidate.text,
				timeRange: candidate.range,
				score: Number(Math.min(0.99, scored.score + bonus).toFixed(2)),
				dimensions: scored.dimensions
			};
		})
		.sort((a, b) => b.score - a.score)
		.slice(0, limit);
}

export function detectLanguage(text: string) {
	const sample = text.toLowerCase().slice(0, 5000);
	if (/[\u0900-\u097F]/.test(sample)) return 'Hindi';
	if (/[\u0600-\u06FF]/.test(sample)) return 'Arabic';
	if (/[\u4e00-\u9fff]/.test(sample)) return 'Chinese';
	if (/[\u0400-\u04FF]/.test(sample)) return 'Russian';
	const tokens = sample.match(/[a-zà-ÿ']+/g) ?? [];
	if (tokens.length < 5) return 'Unknown';
	const scores = Object.entries(LANGUAGE_HINTS).map(([language, hints]) => {
		const set = new Set(hints);
		let score = 0;
		for (const token of tokens.slice(0, 600)) if (set.has(token)) score += 1;
		return { language, score };
	});
	scores.sort((a, b) => b.score - a.score);
	const threshold = tokens.length < 30 ? 2 : 4;
	return scores[0] && scores[0].score >= threshold ? scores[0].language : 'Unknown';
}

export function keywordsFromText(text: string, limit = 10) {
	const words = stripMarkup(text)
		.toLowerCase()
		.match(/[a-z][a-z'-]{2,}/g) ?? [];
	const counts = new Map<string, number>();
	for (const raw of words) {
		const word = raw.replace(/^['-]+|['-]+$/g, '');
		if (word.length < 4 || STOP_WORDS.has(word)) continue;
		counts.set(word, (counts.get(word) ?? 0) + 1);
	}
	return [...counts.entries()]
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.slice(0, limit)
		.map(([word]) => word);
}

export function summarizeText(text: string, maxSentences = 2) {
	const sentences = splitSentences(text);
	if (!sentences.length) return '';
	if (sentences.length <= maxSentences) return sentences.join(' ');
	const keywords = new Set(keywordsFromText(text, 8));
	const ranked = sentences.map((sentence, index) => {
		const words = sentence.toLowerCase().match(/[a-z][a-z'-]{2,}/g) ?? [];
		const overlap = words.filter((word) => keywords.has(word)).length;
		const positionBonus = index < 3 ? 1.5 - index * 0.3 : 0;
		const lengthPenalty = sentence.length > 260 ? -0.6 : 0;
		return { sentence, index, score: overlap + positionBonus + lengthPenalty };
	});
	return ranked
		.sort((a, b) => b.score - a.score)
		.slice(0, maxSentences)
		.sort((a, b) => a.index - b.index)
		.map((item) => item.sentence)
		.join(' ');
}

export function analyzeText(
	text: string,
	options: { durationSec?: number; language?: string; hookCount?: number } = {}
): ContentAssessment {
	const clean = stripMarkup(text);
	const words = clean.match(/\S+/g)?.length ?? 0;
	const sentences = splitSentences(text);
	const paragraphs = text
		.split(/\n\s*\n/)
		.map((part) => part.trim())
		.filter(Boolean).length;
	const questions = sentences.filter((sentence) => /\?$/.test(sentence.trim())).length;
	const minutes = words / 200;
	return {
		words,
		characters: clean.length,
		sentences: sentences.length,
		paragraphs: Math.max(1, paragraphs),
		readingMinutes: Number(Math.max(0.1, minutes).toFixed(1)),
		speakingWpm: options.durationSec && options.durationSec > 1 ? Math.round(words / (options.durationSec / 60)) : undefined,
		language: options.language || detectLanguage(clean),
		keywords: keywordsFromText(clean, 10),
		summary: summarizeText(clean, 2),
		questions,
		durationSec: options.durationSec,
		hookCount: options.hookCount ?? 0
	};
}

function yamlValue(value: string) {
	return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ').slice(0, 500)}"`;
}

function formatDurationLabel(durationSec: number | undefined) {
	if (!durationSec || !Number.isFinite(durationSec)) return '—';
	const total = Math.round(durationSec);
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const s = total % 60;
	if (h > 0) return `${h}h ${m}m ${s}s`;
	if (m > 0) return `${m}m ${s}s`;
	return `${s}s`;
}

function timestampedTranscript(segments: TranscriptSegment[], url: string, platform: string) {
	if (!segments.length) return '';
	const isYouTube = /youtube|youtu\.be/i.test(platform) && /youtube\.com|youtu\.be/.test(url);
	const lines: string[] = [];
	let currentParagraph = '';
	let paragraphStart = 0;
	const flush = () => {
		if (!currentParagraph.trim()) return;
		const link = isYouTube ? `[${clock(paragraphStart)}](${url}${url.includes('?') ? '&' : '?'}t=${Math.floor(paragraphStart)}s)` : `[${clock(paragraphStart)}]`;
		lines.push(`${link} ${currentParagraph.trim()}`);
		lines.push('');
		currentParagraph = '';
	};
	for (const segment of segments) {
		const text = stripMarkup(segment.text);
		if (!text) continue;
		if (!currentParagraph) paragraphStart = segment.start;
		currentParagraph = `${currentParagraph} ${text}`.trim();
		if (currentParagraph.length >= 220 || /[.!?…]$/.test(text)) flush();
	}
	flush();
	return lines.join('\n').trim();
}

export function transcriptTextFromSegments(segments: TranscriptSegment[]) {
	return segments
		.map((segment) => stripMarkup(segment.text))
		.filter(Boolean)
		.join(' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function buildMarkdownNote(input: IngestSourceInput) {
	const fetched = input.fetchedAt || new Date().toISOString().slice(0, 10);
	const captionType = input.captionType || 'transcript';
	const tags = /youtube|youtu\.be/i.test(input.platform)
		? 'yt-transcript'
		: captionType === 'article'
			? 'web-article'
			: captionType === 'whisper'
				? 'whisper-transcript'
				: 'media-transcript';
	const frontmatter = [
		'---',
		`title: ${yamlValue(input.title || 'Untitled source')}`,
		`url: ${yamlValue(input.url)}`,
		`platform: ${yamlValue(input.platform)}`,
		`creator: ${yamlValue(input.author || 'Unknown')}`,
		`fetched: ${yamlValue(fetched)}`,
		`language: ${yamlValue(input.language || 'Unknown')}`,
		`caption_type: ${yamlValue(captionType)}`,
		`duration: ${yamlValue(formatDurationLabel(input.durationSec))}`,
		`tags:`,
		`  - ${tags}`,
		'---',
		''
	].join('\n');
	const details = [
		`# ${input.title || 'Untitled source'}`,
		'',
		'## Video Details',
		'| Field | Value |',
		'|-------|-------|',
		`| URL | ${input.url} |`,
		`| Platform | ${input.platform} |`,
		`| Creator | ${input.author || 'Unknown'} |`,
		`| Duration | ${formatDurationLabel(input.durationSec)} |`,
		`| Language | ${input.language || 'Unknown'} (${captionType}) |`,
		`| Fetched | ${fetched} |`,
		''
	].join('\n');
	const description = input.description?.trim()
		? `## Description\n\n${input.description.trim().slice(0, 4000)}\n`
		: '';
	const body = input.bodyMarkdown?.trim() ? input.bodyMarkdown.trim() : timestampedTranscript(input.segments, input.url, input.platform);
	const keywords = input.keywords?.length ? `## Keywords\n\n${input.keywords.map((word) => `- ${word}`).join('\n')}\n` : '';
	const section = input.bodyMarkdown?.trim() ? '## Content' : '## Transcript';
	return `${frontmatter}${details}\n${description}\n${section}\n\n${body || '_No transcript text was found._'}\n\n${keywords}`.replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export function buildScript(input: IngestSourceInput) {
	const title = input.title || 'Untitled source';
	const hooks = buildHookCandidates(input.segments, transcriptTextFromSegments(input.segments) || stripMarkup(input.bodyMarkdown ?? ''), 3);
	const header = [
		`# SCRIPT — ${title}`,
		'',
		`Source: ${input.url}`,
		`Platform: ${input.platform}${input.author ? ` · ${input.author}` : ''}`,
		`Duration: ${formatDurationLabel(input.durationSec)} · Language: ${input.language || 'Unknown'} · Caption: ${input.captionType || 'transcript'}`,
		''
	].join('\n');
	const hookBlock = hooks.length
		? `## Hook options\n\n${hooks.map((hook, index) => `${index + 1}. [${hook.timeRange}] ${hook.text} (score ${hook.score.toFixed(2)})`).join('\n')}\n\n`
		: '';
	let body = '';
	if (input.segments.length) {
		const lines: string[] = [];
		let buffer = '';
		let start = 0;
		for (const segment of input.segments) {
			const text = stripMarkup(segment.text);
			if (!text) continue;
			if (!buffer) start = segment.start;
			buffer = `${buffer} ${text}`.trim();
			if (buffer.length >= 180 || /[.!?…]$/.test(text)) {
				lines.push(`[${clock(start)}] ${buffer}`);
				buffer = '';
			}
		}
		if (buffer) lines.push(`[${clock(start)}] ${buffer}`);
		body = lines.join('\n\n');
	} else if (input.bodyMarkdown) {
		body = stripMarkup(input.bodyMarkdown)
			.replace(/([.!?])\s+/g, '$1\n\n')
			.trim();
	}
	return `${header}${hookBlock}## Script\n\n${body || '_No transcript text was found._'}\n`;
}

function srtTimestamp(seconds: number) {
	const ms = Math.max(0, Math.round((seconds || 0) * 1000));
	const h = Math.floor(ms / 3600000);
	const m = Math.floor((ms % 3600000) / 60000);
	const s = Math.floor((ms % 60000) / 1000);
	const rest = ms % 1000;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(rest).padStart(3, '0')}`;
}

function vttTimestamp(seconds: number) {
	return srtTimestamp(seconds).replace(',', '.');
}

export function buildSrt(segments: TranscriptSegment[]) {
	return segments
		.filter((segment) => segment.text.trim())
		.map((segment, index) => {
			const start = segment.start;
			const end = segment.start + Math.max(0.4, segment.duration || 2);
			return `${index + 1}\n${srtTimestamp(start)} --> ${srtTimestamp(end)}\n${stripMarkup(segment.text)}\n`;
		})
		.join('\n')
		.trim();
}

export function buildVtt(segments: TranscriptSegment[]) {
	const cues = segments
		.filter((segment) => segment.text.trim())
		.map((segment) => {
			const start = segment.start;
			const end = segment.start + Math.max(0.4, segment.duration || 2);
			return `${vttTimestamp(start)} --> ${vttTimestamp(end)}\n${stripMarkup(segment.text)}\n`;
		})
		.join('\n');
	return `WEBVTT\n\n${cues}`.trim() + '\n';
}

export function formatDurationInput(seconds: number | undefined) {
	if (!seconds || !Number.isFinite(seconds)) return '—';
	return clock(seconds);
}

export function hooksToMarkdown(hooks: HookCandidate[]) {
	return hooks.map((hook, index) => `${index + 1}. [${hook.timeRange}] ${hook.text} — score ${hook.score.toFixed(2)}`).join('\n');
}
