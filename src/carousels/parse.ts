// Canonical social & editorial carousel post parser (`@artificiality/present/carousels`).
// Shared by Publishing Studio (carousel authoring & PNG/PDF export) and The Journal (`/carousels/*`).

export type CarouselMood = 'paper' | 'ink' | 'primary' | 'warm';
export type CarouselSlideType =
	| 'title'
	| 'statement'
	| 'number'
	| 'quote'
	| 'list'
	| 'closing'
	| 'image';

export interface CarouselSlideData {
	type: CarouselSlideType;
	mood: CarouselMood;
	eyebrow?: string;
	heading?: string;
	body: string[];
	items: string[];
	/** Paragraphs written after the list items. */
	after: string[];
	quote?: string;
	attribution?: string;
	source?: string;
	/** `![alt](file.png)`: attached image filename or URL. */
	image?: { src: string; alt: string };
}

export interface CarouselPost {
	title: string;
	slug: string;
	/** ISO date from `date:` in frontmatter, else today. */
	date: string;
	/** `YYYY-MM-DD-slug` export folder / archive slug. */
	folder: string;
	palette: string;
	mood: CarouselMood;
	credit: string;
	source?: string;
	url?: string;
	derivedFrom?: string;
	license: string;
	numbers: 'big' | 'small' | 'none';
	slides: CarouselSlideData[];
}

export type CarouselInlineSpan =
	| { kind: 'text'; text: string }
	| { kind: 'bold'; text: string }
	| { kind: 'italic'; text: string };

const MOODS: CarouselMood[] = ['paper', 'ink', 'primary', 'warm'];
const TYPES: CarouselSlideType[] = [
	'title',
	'statement',
	'number',
	'quote',
	'list',
	'closing',
	'image'
];
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const SLIDE_KEYS = new Set(['type', 'mood', 'eyebrow', 'source']);
const KV = /^([a-z][a-z_-]*):\s*(.*)$/;

export const CAROUSEL_DEFAULTS = {
	credit: 'artificialityinstitute.org',
	license: 'CC BY 4.0',
	palette: 'institute',
	mood: 'paper' as CarouselMood
};

export function parseCarouselPost(text: string): CarouselPost {
	const lines = unfenceCarousel(text).replace(/\r\n?/g, '\n').split('\n');
	const meta: Record<string, string> = {};
	let i = 0;

	if (lines[0]?.trim() === '---') {
		i = 1;
		while (i < lines.length && lines[i].trim() !== '---') {
			const m = lines[i].match(KV);
			if (m) meta[m[1]] = m[2].trim();
			i++;
		}
		i++;
	}

	const blocks: string[][] = [[]];
	for (; i < lines.length; i++) {
		if (lines[i].trim() === '---') blocks.push([]);
		else blocks[blocks.length - 1].push(lines[i]);
	}

	const mood = asMood(meta.mood) ?? CAROUSEL_DEFAULTS.mood;
	const title = meta.title?.trim() || 'untitled';
	const date = /^\d{4}-\d{2}-\d{2}$/.test(meta.date?.trim() ?? '')
		? meta.date.trim()
		: carouselToday();
	const slug = slugifyCarousel(title);
	const slides = blocks
		.filter((b) => b.some((l) => l.trim()))
		.map((b, n) => parseSlideBlock(b, n === 0, mood));

	return {
		title,
		slug,
		date,
		folder: `${date}-${slug}`,
		palette: meta.palette?.trim() || CAROUSEL_DEFAULTS.palette,
		mood,
		credit: meta.credit?.trim() || meta.handle?.trim() || CAROUSEL_DEFAULTS.credit,
		source: meta.source?.trim() || undefined,
		url: meta.url?.trim() || undefined,
		derivedFrom: meta.derived_from?.trim() || undefined,
		license:
			meta.license?.trim() === 'none'
				? ''
				: meta.license?.trim() || CAROUSEL_DEFAULTS.license,
		numbers:
			(['big', 'small', 'none'] as const).find((n) => n === meta.numbers?.trim()) ?? 'big',
		slides
	};
}

function parseSlideBlock(
	lines: string[],
	first: boolean,
	defaultMood: CarouselMood
): CarouselSlideData {
	const meta: Record<string, string> = {};
	let i = 0;
	while (i < lines.length) {
		const m = lines[i].match(KV);
		if (m && SLIDE_KEYS.has(m[1])) {
			meta[m[1]] = m[2].trim();
			i++;
		} else if (!lines[i].trim() && Object.keys(meta).length === 0) i++;
		else break;
	}

	let heading: string | undefined;
	const body: string[] = [];
	const items: string[] = [];
	const after: string[] = [];
	const quoteLines: string[] = [];
	let attribution: string | undefined;
	let image: CarouselSlideData['image'];
	let para: string[] = [];
	const flush = () => {
		if (para.length) {
			(items.length ? after : body).push(para.join(' '));
			para = [];
		}
	};

	for (; i < lines.length; i++) {
		const l = lines[i].trim();
		if (!l) {
			flush();
			continue;
		}
		const img = l.match(IMAGE);
		if (img && !image) {
			flush();
			image = { alt: img[1], src: img[2] };
			continue;
		}
		if (/^#{1,3}\s+/.test(l) && !heading) {
			flush();
			heading = l.replace(/^#{1,3}\s+/, '');
			continue;
		}
		if (l.startsWith('>')) {
			flush();
			quoteLines.push(l.replace(/^>\s?/, ''));
			continue;
		}
		if (/^(—|--|-- )\s*/.test(l) && quoteLines.length && !attribution) {
			attribution = l.replace(/^(—|--)\s*/, '');
			continue;
		}
		if (/^([-*•]|\d+[.)])\s+/.test(l)) {
			flush();
			items.push(l.replace(/^([-*•]|\d+[.)])\s+/, ''));
			continue;
		}
		para.push(l);
	}
	flush();

	const quote = quoteLines.length ? quoteLines.join(' ') : undefined;
	const explicit = asType(meta.type);
	const type: CarouselSlideType =
		explicit ??
		(image
			? 'image'
			: quote
				? 'quote'
				: heading && isCarouselNumber(heading)
					? 'number'
					: items.length
						? 'list'
						: first
							? 'title'
							: 'statement');

	return {
		type,
		mood: asMood(meta.mood) ?? defaultMood,
		eyebrow: meta.eyebrow || undefined,
		heading,
		body,
		items,
		after,
		quote,
		attribution,
		source: meta.source || undefined,
		image
	};
}

export function isCarouselNumber(s: string): boolean {
	return /^[~≈<>+\-]?\s?[$€£]?\d[\d,.]*\s?(%|x|×|k|K|M|B|bn|pts?|percent)?$/.test(s.trim());
}

function asMood(v?: string): CarouselMood | undefined {
	return MOODS.includes(v as CarouselMood) ? (v as CarouselMood) : undefined;
}

function asType(v?: string): CarouselSlideType | undefined {
	return TYPES.includes(v as CarouselSlideType) ? (v as CarouselSlideType) : undefined;
}

export function slugifyCarousel(s: string): string {
	return (
		s
			.toLowerCase()
			.normalize('NFKD')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '') || 'post'
	);
}

/**
 * Safe AST tokenizer for inline `**bold**` and `*italic*` / `_italic_` spans (zero raw HTML).
 */
export function parseCarouselInline(input: string): CarouselInlineSpan[] {
	const spans: CarouselInlineSpan[] = [];
	const pattern = /\*\*(.+?)\*\*|(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?!\w)|(?<![_\w])_(?!\s)(.+?)(?<!\s)_(?!\w)/g;
	let lastIndex = 0;
	for (const match of input.matchAll(pattern)) {
		const idx = match.index ?? 0;
		if (idx > lastIndex) {
			spans.push({ kind: 'text', text: input.slice(lastIndex, idx) });
		}
		if (match[1] !== undefined) {
			spans.push({ kind: 'bold', text: match[1] });
		} else {
			spans.push({ kind: 'italic', text: match[2] ?? match[3] ?? '' });
		}
		lastIndex = idx + match[0].length;
	}
	if (lastIndex < input.length) {
		spans.push({ kind: 'text', text: input.slice(lastIndex) });
	}
	return spans.length ? spans : [{ kind: 'text', text: input }];
}

export function carouselImageNames(post: CarouselPost): string[] {
	return [
		...new Set(
			post.slides
				.map((s) => s.image?.src)
				.filter((n): n is string => !!n && !/^(https?:)?\/\//.test(n) && !n.startsWith('/'))
		)
	];
}

export function carouselToday(): string {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function unfenceCarousel(text: string): string {
	const m = text.trim().match(/^```[a-z]*\s*\n([\s\S]*?)\n```\s*$/i);
	return m ? m[1] : text;
}
