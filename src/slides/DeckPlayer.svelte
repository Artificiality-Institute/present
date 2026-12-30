<script lang="ts">
	/**
	 * Reusable 16:9 (1920 × 1080) deck player upstreamed from Institute OS and generalized for any
	 * `ResolvedSlide[]` deck (Commons chart decks with progressive `builds`, talks, and briefings).
	 * Scales the 1920 × 1080 stage cleanly to any viewport, with keyboard navigation (`←`/`→`/`Space`,
	 * `G` all-slides overview grid, `F` fullscreen, `N` speaker notes, `Esc` exit).
	 */
	import type { ResolvedSlide } from '../deck';
	import { buildSteps, positions, stepRows } from '../deck';
	import Chart from '../Chart.svelte';
	import ChartFrame from '../frames/ChartFrame.svelte';
	import TextSlideView from './TextSlide.svelte';

	let {
		title,
		kicker = '',
		mark = '',
		slides,
		syncChannel,
		onExit
	}: {
		title: string;
		kicker?: string;
		mark?: string;
		slides: ResolvedSlide[];
		/** Optional BroadcastChannel name for keeping a separate presenter-notes window in step. */
		syncChannel?: string;
		onExit?: () => void;
	} = $props();

	let posIndex = $state(0);
	let overview = $state(false);
	let showNotes = $state(false);
	let barShown = $state(true);
	let innerWidth = $state(1920);
	let innerHeight = $state(1080);
	let rootEl = $state<HTMLDivElement | null>(null);
	let barTimer: ReturnType<typeof setTimeout> | undefined;

	const posList = $derived(positions(slides));
	const totalSteps = $derived(Math.max(1, posList.length));
	const safePos = $derived(posList[Math.min(posIndex, totalSteps - 1)] ?? { slide: 0, step: 0 });
	const activeSlide = $derived(slides[safePos.slide]);
	const scale = $derived(Math.min(innerWidth / 1920, (showNotes ? innerHeight * 0.76 : innerHeight) / 1080));

	let channel: BroadcastChannel | null = null;

	$effect(() => {
		if (!syncChannel || typeof BroadcastChannel === 'undefined') return;
		const bc = new BroadcastChannel(syncChannel);
		channel = bc;
		bc.onmessage = (ev: MessageEvent<{ type?: string; posIndex?: number }>) => {
			if (ev.data?.type === 'pos' && typeof ev.data.posIndex === 'number') {
				const clamped = Math.max(0, Math.min(totalSteps - 1, ev.data.posIndex));
				if (clamped !== posIndex) posIndex = clamped;
			}
		};
		return () => {
			bc.close();
			if (channel === bc) channel = null;
		};
	});

	function setPos(nextIdx: number) {
		const clamped = Math.max(0, Math.min(totalSteps - 1, nextIdx));
		posIndex = clamped;
		channel?.postMessage({ type: 'pos', posIndex: clamped });
	}

	function go(delta: number) {
		setPos(posIndex + delta);
	}

	function jumpToSlide(slideIdx: number) {
		const found = posList.findIndex((p) => p.slide === slideIdx);
		if (found >= 0) setPos(found);
		overview = false;
	}

	function toggleFullscreen() {
		if (typeof document === 'undefined') return;
		if (document.fullscreenElement) document.exitFullscreen?.();
		else rootEl?.requestFullscreen?.().catch(() => {});
	}

	function revealBar() {
		barShown = true;
		clearTimeout(barTimer);
		barTimer = setTimeout(() => {
			barShown = false;
		}, 2600);
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const tag = (e.target as HTMLElement | null)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
		if (e.key === 'g' || e.key === 'G') {
			e.preventDefault();
			overview = !overview;
			return;
		}
		if (e.key === 'n' || e.key === 'N') {
			e.preventDefault();
			showNotes = !showNotes;
			return;
		}
		if (overview) {
			if (e.key === 'Escape') overview = false;
			return;
		}
		if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) {
			e.preventDefault();
			go(1);
		} else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) {
			e.preventDefault();
			go(-1);
		} else if (e.key === 'Home') {
			posIndex = 0;
		} else if (e.key === 'End') {
			posIndex = totalSteps - 1;
		} else if (e.key === 'f' || e.key === 'F') {
			toggleFullscreen();
		} else if (e.key === 'Escape' && !document.fullscreenElement) {
			onExit?.();
		}
	}
</script>

<svelte:window bind:innerWidth bind:innerHeight onkeydown={handleKeydown} />

{#snippet renderSlideAt(slide: ResolvedSlide, stepIdx: number)}
	{#if slide.type === 'chart'}
		{@const steps = buildSteps(slide.def, slide.builds)}
		{@const step = steps[Math.min(stepIdx, steps.length - 1)]}
		<ChartFrame
			frame="slide"
			headline={step.headline}
			subtitle={step.subtitle}
			footnote={step.def.footnote ?? ''}
			lineage={slide.lineage}
			chartId={slide.chart}
			{mark}
		>
			<Chart def={step.def} rows={stepRows(step, slide.rows)} frame="slide" />
		</ChartFrame>
	{:else}
		<TextSlideView {slide} {kicker} {mark} />
	{/if}
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	bind:this={rootEl}
	onmousemove={revealBar}
	onclick={(e) => {
		if (overview || (e.target as HTMLElement).closest('[data-deck-hud]')) return;
		go(e.clientX < innerWidth / 3 ? -1 : 1);
	}}
	style="position:fixed; inset:0; z-index:50; background:#141413; color:#FAF8F2; overflow:hidden; display:flex; flex-direction:column;"
>
	<div style="position:relative; flex:1; min-height:0;">
		{#if activeSlide}
			<div
				style="position:absolute; left:50%; top:50%; width:1920px; height:1080px; transform:translate(-50%, -50%) scale({scale}); transform-origin:center center;"
			>
				{@render renderSlideAt(activeSlide, safePos.step)}
			</div>
		{/if}
	</div>

	{#if showNotes && activeSlide?.notes}
		<aside
			data-deck-hud
			aria-label="Speaker notes"
			style="padding:14px 24px; max-height:24vh; overflow-y:auto; background:#1E1E1C; border-top:1px solid #3D3D3A; font-family:var(--font-serif); font-size:16px; line-height:1.5; color:#FAF8F2;"
		>
			{activeSlide.notes}
		</aside>
	{/if}

	<div
		data-deck-hud
		style="position:absolute; top:0; left:0; right:0; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; padding:10px 16px; background:rgba(20,20,19,0.88); font-family:var(--font-mono); font-size:12px; letter-spacing:0.05em; transition:opacity 160ms; opacity:{barShown || overview ? 1 : 0}; pointer-events:{barShown || overview ? 'auto' : 'none'};"
	>
		<span>
			{title} · Slide {safePos.slide + 1} / {slides.length} · ← → move · G all slides · N notes · F fullscreen
		</span>
		<span style="display:flex; gap:8px;">
			<button type="button" onclick={() => (overview = !overview)} style="border:1px solid #6B6B66; border-radius:4px; padding:4px 10px; background:transparent; color:inherit; cursor:pointer;">All slides</button>
			<button type="button" onclick={() => (showNotes = !showNotes)} style="border:1px solid #6B6B66; border-radius:4px; padding:4px 10px; background:transparent; color:inherit; cursor:pointer;">Notes</button>
			<button type="button" onclick={() => go(-1)} style="border:1px solid #6B6B66; border-radius:4px; padding:4px 10px; background:transparent; color:inherit; cursor:pointer;">Prev</button>
			<button type="button" onclick={() => go(1)} style="border:1px solid #6B6B66; border-radius:4px; padding:4px 10px; background:transparent; color:inherit; cursor:pointer;">Next</button>
			<button type="button" onclick={toggleFullscreen} style="border:1px solid #6B6B66; border-radius:4px; padding:4px 10px; background:transparent; color:inherit; cursor:pointer;">Fullscreen</button>
			{#if onExit}
				<button type="button" onclick={onExit} style="border:1px solid #6B6B66; border-radius:4px; padding:4px 10px; background:transparent; color:inherit; cursor:pointer;">Exit</button>
			{/if}
		</span>
	</div>

	{#if overview}
		{@const TW = 352}
		<div
			data-deck-hud
			style="position:absolute; inset:0; top:48px; overflow-y:auto; background:#141413; padding:24px; display:grid; grid-template-columns:repeat(auto-fill, {TW}px); gap:24px; justify-content:center; align-content:start;"
		>
			{#each slides as s, idx (idx)}
				<button
					type="button"
					onclick={() => jumpToSlide(idx)}
					style="width:{TW}px; padding:0; border:1px solid {idx === safePos.slide ? '#C8643C' : '#3D3D3A'}; border-radius:4px; background:#FAF8F2; overflow:hidden; cursor:pointer; text-align:left;"
				>
					<div style="width:{TW}px; height:{(TW * 9) / 16}px; overflow:hidden;">
						<div style="width:1920px; height:1080px; transform:scale({TW / 1920}); transform-origin:top left; pointer-events:none;">
							{@render renderSlideAt(s, Math.max(0, (s.steps ?? 1) - 1))}
						</div>
					</div>
				</button>
			{/each}
		</div>
	{/if}
</div>
