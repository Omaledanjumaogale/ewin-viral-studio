export type Campaign = {
	id: string;
	name: string;
	status: 'draft' | 'running' | 'review' | 'approved' | 'exported';
	brief: string;
	audience: string;
	assets: number;
	created: string;
	franchise: string;
};

export type Source = {
	id: string;
	title: string;
	type: 'url' | 'upload' | 'licensed';
	platform: string;
	rights: 'cleared' | 'pending_review' | 'restricted' | 'unknown' | 'expired';
	duration: string;
	transcript: boolean;
};

export type Hook = {
	id: string;
	text: string;
	score: number;
	dimensions: { curiosity: number; clarity: number; surprise: number; relevance: number; context: number };
	timeRange: string;
	source: string;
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
};

export const campaigns: Campaign[] = [
	{ id: 'c1', name: 'Opportunity Radar — Q1 Skills', status: 'review', brief: 'Turn trending AI skills into short explainer videos for young professionals.', audience: 'Graduates & early career', assets: 14, created: '2026-12-20', franchise: 'Opportunity Radar' },
	{ id: 'c2', name: 'Think Different — Critical Thinking', status: 'running', brief: 'Philosophical short-form series on everyday reasoning.', audience: 'Students', assets: 8, created: '2026-12-19', franchise: 'Think Different' },
	{ id: 'c3', name: 'Money Matters — Budgeting 101', status: 'approved', brief: 'Financial literacy carousel + 9:16 videos.', audience: 'Young adults', assets: 22, created: '2026-12-17', franchise: 'Money Matters' },
	{ id: 'c4', name: 'Future Watch — AI at Work', status: 'draft', brief: 'Technology and future-of-work explainer campaign.', audience: 'Professionals', assets: 0, created: '2026-12-22', franchise: 'Future Watch' }
];

export const sources: Source[] = [
	{ id: 's1', title: 'Uploaded: career-skills-interview.mp4', type: 'upload', platform: 'Upload', rights: 'cleared', duration: '12:34', transcript: true },
	{ id: 's2', title: 'https://example.com/talk/ai-future', type: 'url', platform: 'YouTube', rights: 'pending_review', duration: '45:10', transcript: true },
	{ id: 's3', title: 'Licensed clip pack — finance basics', type: 'licensed', platform: 'Library', rights: 'cleared', duration: '08:22', transcript: false },
	{ id: 's4', title: 'https://example.com/article/trends', type: 'url', platform: 'Web', rights: 'restricted', duration: '—', transcript: false }
];

export const hooks: Hook[] = [
	{ id: 'h1', text: 'The skill that will matter more than coding in 2027.', score: 0.92, dimensions: { curiosity: 0.95, clarity: 0.9, surprise: 0.88, relevance: 0.94, context: 0.91 }, timeRange: '00:12–00:24', source: 's1' },
	{ id: 'h2', text: 'Why most graduates fail the first job interview.', score: 0.87, dimensions: { curiosity: 0.85, clarity: 0.92, surprise: 0.8, relevance: 0.88, context: 0.9 }, timeRange: '03:41–03:55', source: 's1' },
	{ id: 'h3', text: 'AI will not replace you. But someone using AI will.', score: 0.84, dimensions: { curiosity: 0.82, clarity: 0.9, surprise: 0.78, relevance: 0.86, context: 0.85 }, timeRange: '07:10–07:22', source: 's2' }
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
	{ id: 'a1', name: 'opportunity-radar-q1-v1.mp4', type: 'video', format: '9:16', status: 'approved', duration: '00:32' },
	{ id: 'a2', name: 'opportunity-radar-q1-v2.mp4', type: 'video', format: '9:16', status: 'qc_pending', duration: '00:28' },
	{ id: 'a3', name: 'money-matters-carousel.zip', type: 'image', format: '1:1', status: 'rendered' },
	{ id: 'a4', name: 'think-different-article.md', type: 'article', format: 'text', status: 'approved' },
	{ id: 'a5', name: 'future-watch-thumb.png', type: 'image', format: '16:9', status: 'rendered' }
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
