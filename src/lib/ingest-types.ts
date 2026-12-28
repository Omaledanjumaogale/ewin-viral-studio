export type TranscriptSegment = {
	start: number;
	duration: number;
	text: string;
};

export type HookDimensions = {
	curiosity: number;
	clarity: number;
	surprise: number;
	relevance: number;
	context: number;
};

export type HookCandidate = {
	text: string;
	timeRange: string;
	score: number;
	dimensions: HookDimensions;
};

export type ContentAssessment = {
	words: number;
	characters: number;
	sentences: number;
	paragraphs: number;
	readingMinutes: number;
	speakingWpm?: number;
	language: string;
	keywords: string[];
	summary: string;
	questions: number;
	durationSec?: number;
	hookCount: number;
};

export type IngestSourceInput = {
	title?: string;
	url: string;
	platform: string;
	author?: string;
	durationSec?: number;
	language?: string;
	captionType?: string;
	fetchedAt?: string;
	description?: string;
	bodyMarkdown?: string;
	segments: TranscriptSegment[];
	keywords?: string[];
};

export type IngestResult = {
	ok: true;
	url: string;
	platform: string;
	kind: 'youtube' | 'article' | 'media';
	title: string;
	author?: string;
	description?: string;
	thumbnail?: string;
	publishedAt?: string;
	durationSec?: number;
	language?: string;
	captionType?: string;
	availableLanguages?: { code: string; name: string; generated: boolean }[];
	segments: TranscriptSegment[];
	transcriptText: string;
	markdown: string;
	script: string;
	srt: string;
	vtt: string;
	assessment: ContentAssessment;
	hooks: HookCandidate[];
	warnings: string[];
};

export type TranscribeResult = {
	ok: true;
	title?: string;
	language?: string;
	model?: string;
	durationSec?: number;
	segments: TranscriptSegment[];
	transcriptText: string;
	markdown: string;
	script: string;
	srt: string;
	vtt: string;
	assessment: ContentAssessment;
	hooks: HookCandidate[];
	warnings: string[];
};
