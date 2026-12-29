<script lang="ts">
	/**
	 * Fluid responsive container that scales a pixel-exact `<CarouselSlide>` (`1080×1350`, `1080×1920`, etc.)
	 * cleanly to fit any container width (cards, `/carousels/[slug]`, or Studio preview grids).
	 */
	import CarouselSlideView from './CarouselSlide.svelte';
	import { CAROUSEL_FRAMES, type CarouselFrame } from './frames';
	import type { CarouselPost, CarouselSlideData } from './parse';

	let {
		post,
		slide,
		frame = CAROUSEL_FRAMES.portrait,
		index = 0,
		total = 1,
		assets = {},
		brandLabel,
		wordmarkOnPaperSrc,
		wordmarkInverseSrc
	}: {
		post: CarouselPost;
		slide: CarouselSlideData;
		frame?: CarouselFrame;
		index?: number;
		total?: number;
		assets?: Record<string, string>;
		brandLabel?: string;
		wordmarkOnPaperSrc?: string;
		wordmarkInverseSrc?: string;
	} = $props();

	let containerWidth = $state(360);
	const scale = $derived(Math.max(0.05, containerWidth / frame.w));
</script>

<div
	bind:clientWidth={containerWidth}
	class="cs-stage-box"
	style="aspect-ratio: {frame.w} / {frame.h};"
>
	<div
		class="cs-stage-scaled"
		style="width:{frame.w}px;height:{frame.h}px;transform:scale({scale});"
	>
		<CarouselSlideView
			{post}
			{slide}
			{frame}
			{index}
			{total}
			{assets}
			{brandLabel}
			{wordmarkOnPaperSrc}
			{wordmarkInverseSrc}
		/>
	</div>
</div>

<style>
	.cs-stage-box {
		position: relative;
		width: 100%;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg);
	}
	.cs-stage-scaled {
		position: absolute;
		top: 0;
		left: 0;
		transform-origin: top left;
		pointer-events: none;
	}
</style>
