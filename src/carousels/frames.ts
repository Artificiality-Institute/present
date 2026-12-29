export type CarouselFrameId = 'portrait' | 'story' | 'square' | 'card';

export interface CarouselFrame {
	id: CarouselFrameId;
	label: string;
	channels: string;
	out: string;
	w: number;
	h: number;
	u: number;
}

export const CAROUSEL_FRAMES: Record<CarouselFrameId, CarouselFrame> = {
	portrait: {
		id: 'portrait',
		label: '4:5',
		channels: 'Instagram feed · LinkedIn carousel (PDF)',
		out: 'instagram',
		w: 1080,
		h: 1350,
		u: 1
	},
	story: {
		id: 'story',
		label: '9:16',
		channels: 'TikTok · Stories · Reels cover',
		out: 'tiktok',
		w: 1080,
		h: 1920,
		u: 1.08
	},
	square: {
		id: 'square',
		label: '1:1',
		channels: 'Square feed post',
		out: 'square',
		w: 1080,
		h: 1080,
		u: 0.92
	},
	card: {
		id: 'card',
		label: '1.91:1',
		channels: 'LinkedIn single image · link card',
		out: 'linkedin-image',
		w: 1200,
		h: 627,
		u: 0.62
	}
};

export const CAROUSEL_FRAME_IDS = Object.keys(CAROUSEL_FRAMES) as CarouselFrameId[];
