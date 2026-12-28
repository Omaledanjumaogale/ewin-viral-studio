import type { ContentAssessment, HookCandidate, TranscriptSegment } from './ingest-types';

export type Campaign = {
	id: string;
	name: string;
	status: 'draft' | 'running' | 'review' | 'approved' | 'exported';
	brief: string;
	audience: string;
	assets: number;
	created: string;
	franchise: string;
	seed?: boolean;
	objective?: string;
	autonomy?: string;
	keywords?: string[];
	angles?: string[];
};

export type SourceKind = 'video' | 'audio' | 'image' | 'document' | 'link';

export type Source = {
	id: string;
	title: string;
	type: 'url' | 'upload' | 'licensed';
	platform: string;
	rights: 'cleared' | 'pending_review' | 'restricted' | 'unknown' | 'expired';
	duration: string;
	transcript: boolean;
	seed?: boolean;
	kind?: SourceKind;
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
	createdAt?: string;
	// Ingest, transcript and analysis fields shared by fetched links and uploaded media.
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
};

export type Hook = {
	id: string;
	text: string;
	score: number;
	dimensions: { curiosity: number; clarity: number; surprise: number; relevance: number; context: number };
	timeRange: string;
	source: string;
	seed?: boolean;
};

export type Skill = {
	id: string;
	version: string;
	category: string;
	risk: 'low' | 'medium' | 'high';
	status: 'stable' | 'staging' | 'draft' | 'deprecated';
	description: string;
	invocations: number;
};

export type Asset = {
	id: string;
	name: string;
	type: 'video' | 'image' | 'audio' | 'caption' | 'article';
	format: string;
	status: 'rendered' | 'qc_pending' | 'approved' | 'rejected';
	duration?: string;
	seed?: boolean;
	campaignId?: string;
	hook?: string;
	ratio?: string;
	mime?: string;
	downloadName?: string;
	sourceIds?: string[];
	createdAt?: string;
	sizeBytes?: number;
	notes?: string;
};

export type BrandPresence = 'subtle_editorial' | 'balanced_brand' | 'campaign_prominent';

export const objectives = [
	'Short-form video campaign',
	'Long-form explainer',
	'Multi-source editorial',
	'Audio-to-content',
	'Repackaging from master'
];

export const audiences = [
	'Graduates & early career',
	'Students',
	'Professionals',
	'Entrepreneurs',
	'Young adults',
	'General public'
];

export const autonomyLevels = [
	'Level 1 — Assisted preparation',
	'Level 2 — Autonomous preparation',
	'Level 3 — Authorized distribution'
];

export const ratioOptions = ['9:16', '1:1', '16:9'];
export const durationOptions = [6, 10, 15, 20];

export const campaigns: Campaign[] = [
	{ id: 'c1', seed: true, name: 'Opportunity Radar — Q1 Skills', status: 'review', brief: 'Turn trending AI skills into short explainer videos for young professionals.', audience: 'Graduates & early career', assets: 14, created: '2026-12-20', franchise: 'Opportunity Radar' },
	{ id: 'c2', seed: true, name: 'Think Different — Critical Thinking', status: 'running', brief: 'Philosophical short-form series on everyday reasoning.', audience: 'Students', assets: 8, created: '2026-12-19', franchise: 'Think Different' },
	{ id: 'c3', seed: true, name: 'Money Matters — Budgeting 101', status: 'approved', brief: 'Financial literacy carousel + 9:16 videos.', audience: 'Young adults', assets: 22, created: '2026-12-17', franchise: 'Money Matters' },
	{ id: 'c4', seed: true, name: 'Future Watch — AI at Work', status: 'draft', brief: 'Technology and future-of-work explainer campaign.', audience: 'Professionals', assets: 0, created: '2026-12-22', franchise: 'Future Watch' }
];

export const sources: Source[] = [
	{
		id: 's1',
		seed: true,
		title: 'Uploaded: career-skills-interview.mp4',
		type: 'upload',
		platform: 'Upload',
		rights: 'cleared',
		duration: '12:34',
		transcript: true,
		kind: 'video',
		fileName: 'career-skills-interview.mp4',
		mime: 'video/mp4',
		transcriptText:
			'The skill that will matter more than coding in 2027 is learning how to learn. Most graduates fail the first job interview because they describe tasks instead of outcomes. AI will not replace you, but someone using AI will. Show one clear example of your work and explain the result in plain numbers.',
		createdAt: '2026-12-20T09:10:00.000Z'
	},
	{
		id: 's2',
		seed: true,
		title: 'https://example.com/talk/ai-future',
		type: 'url',
		platform: 'YouTube',
		rights: 'pending_review',
		duration: '45:10',
		transcript: true,
		kind: 'link',
		url: 'https://example.com/talk/ai-future',
		transcriptText:
			'Teams that write down a simple workflow save hours every week. The future of work belongs to people who can describe a problem clearly and test an idea quickly. Tools change fast, but clear thinking does not.',
		createdAt: '2026-12-20T10:05:00.000Z'
	},
	{
		id: 's3',
		seed: true,
		title: 'Licensed clip pack — finance basics',
		type: 'licensed',
		platform: 'Library',
		rights: 'cleared',
		duration: '08:22',
		transcript: false,
		kind: 'video',
		createdAt: '2026-12-19T14:22:00.000Z'
	},
	{
		id: 's4',
		seed: true,
		title: 'https://example.com/article/trends',
		type: 'url',
		platform: 'Web',
		rights: 'restricted',
		duration: '—',
		transcript: false,
		kind: 'link',
		url: 'https://example.com/article/trends',
		createdAt: '2026-12-19T15:40:00.000Z'
	}
];

export const hooks: Hook[] = [
	{ id: 'h1', seed: true, text: 'The skill that will matter more than coding in 2027.', score: 0.92, dimensions: { curiosity: 0.95, clarity: 0.9, surprise: 0.88, relevance: 0.94, context: 0.91 }, timeRange: '00:12–00:24', source: 's1' },
	{ id: 'h2', seed: true, text: 'Why most graduates fail the first job interview.', score: 0.87, dimensions: { curiosity: 0.85, clarity: 0.92, surprise: 0.8, relevance: 0.88, context: 0.9 }, timeRange: '03:41–03:55', source: 's1' },
	{ id: 'h3', seed: true, text: 'AI will not replace you. But someone using AI will.', score: 0.84, dimensions: { curiosity: 0.82, clarity: 0.9, surprise: 0.78, relevance: 0.86, context: 0.85 }, timeRange: '07:10–07:22', source: 's2' }
];

export const skills: Skill[] = [
	{ id: 'hook-detection', version: '1.2.0', category: 'Editorial', risk: 'medium', status: 'stable', description: 'Identify self-contained, contextually accurate engaging moments.', invocations: 1240 },
	{ id: 'transcription', version: '2.0.1', category: 'Speech', risk: 'low', status: 'stable', description: 'Speech-to-text with word timestamps.', invocations: 3120 },
	{ id: 'creative-diversity', version: '1.0.4', category: 'Creative', risk: 'medium', status: 'staging', description: 'Prevent near-duplicate creative output.', invocations: 410 },
	{ id: 'rights-gate', version: '1.1.0', category: 'Governance', risk: 'high', status: 'stable', description: 'Enforce rights clearance before production.', invocations: 890 },
	{ id: 'rendering', version: '3.0.0', category: 'Production', risk: 'low', status: 'stable', description: 'Deterministic media rendering pipeline.', invocations: 2050 },
	{ id: 'ewin-destination-matching', version: '1.0.0', category: 'E-WIN', risk: 'low', status: 'draft', description: 'Map topics to E-WIN product destinations.', invocations: 60 }
];

export const assets: Asset[] = [
	{ id: 'a1', seed: true, name: 'opportunity-radar-q1-v1.mp4', type: 'video', format: '9:16', status: 'approved', duration: '00:32', campaignId: 'c1' },
	{ id: 'a2', seed: true, name: 'opportunity-radar-q1-v2.mp4', type: 'video', format: '9:16', status: 'qc_pending', duration: '00:28', campaignId: 'c1' },
	{ id: 'a3', seed: true, name: 'money-matters-carousel.zip', type: 'image', format: '1:1', status: 'rendered', campaignId: 'c3' },
	{ id: 'a4', seed: true, name: 'think-different-article.md', type: 'article', format: 'text', status: 'approved', campaignId: 'c2' },
	{ id: 'a5', seed: true, name: 'future-watch-thumb.png', type: 'image', format: '16:9', status: 'rendered', campaignId: 'c4' }
];

export const franchises = [
	'Think Different', 'Opportunity Radar', 'Laugh & Learn', 'Money Matters', 'Future Watch',
	'Street Wisdom', 'SkillUp', 'Unfiltered', 'Business Desk', 'E-WIN Africa'
];

export const kpis = [
	{ label: 'Campaigns in progress', value: '4', delta: '+1 this week' },
	{ label: 'Assets ready for review', value: '6', delta: '2 urgent' },
	{ label: 'Render success rate', value: '98.2%', delta: '+0.4%' },
	{ label: 'Avg. cost per asset', value: '$0.42', delta: '-12%' }
];
