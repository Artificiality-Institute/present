<script lang="ts">
	/**
	 * A text slide on the slide frame (1920 × 1080, padding 80): title, section, quote, big number or text.
	 * Hedvig at weight 400 for titles and numbers, Literata for running text (italic for the quote, the
	 * kit's emphasis), mono for kickers and sources. Colours and type are kit slots and chart tokens; no
	 * hexes. The wordmark sits bottom-left on every text slide, as the chart lockup carries it top-right.
	 */
	import type { DeckSlide } from '../deck';
	let { slide, kicker = '', mark = '' }: { slide: Exclude<DeckSlide, { type: 'chart' }>; kicker?: string; mark?: string } = $props();
	const k = $derived('kicker' in slide && slide.kicker ? slide.kicker : kicker);
</script>

<section class="text-slide text-slide-{slide.type}" style="background:var(--paper);color:var(--ink-1000); width:1920px; height:1080px; box-sizing:border-box; padding:80px; display:flex; flex-direction:column; position:relative; overflow:hidden;">
	{#if slide.type === 'title'}
		<div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
			{#if k}<div style="font-family:var(--font-mono);color:var(--ink-500); font-size:22px; letter-spacing:0.12em; text-transform:uppercase; margin-bottom:36px;">{k}</div>{/if}
			<h1 style="font-family:var(--font-display); font-size:112px; line-height:1.05; letter-spacing:-0.015em; margin:0; font-weight:400; max-width:1500px;">{slide.title}</h1>
			{#if slide.subtitle}<p style="font-family:var(--font-serif);color:var(--ink-700); font-size:40px; line-height:1.3; margin:40px 0 0; max-width:1300px;">{slide.subtitle}</p>{/if}
			{#if slide.date}<div style="font-family:var(--font-mono);color:var(--ink-500); font-size:22px; letter-spacing:0.04em; margin-top:48px;">{slide.date}</div>{/if}
		</div>
	{:else if slide.type === 'section'}
		<div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
			{#if k}<div style="font-family:var(--font-mono); font-size:22px; letter-spacing:0.12em; text-transform:uppercase; margin-bottom:36px; color:var(--chart-emphasis);">{k}</div>{/if}
			<h2 style="font-family:var(--font-display); font-size:96px; line-height:1.08; letter-spacing:-0.015em; margin:0; font-weight:400; max-width:1500px;">{slide.title}</h2>
			{#if slide.subtitle}<p style="font-family:var(--font-serif);color:var(--ink-700); font-size:36px; line-height:1.35; margin:36px 0 0; max-width:1300px;">{slide.subtitle}</p>{/if}
		</div>
	{:else if slide.type === 'quote'}
		<div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
			<blockquote style="font-family:var(--font-serif); font-size:60px; line-height:1.25; font-style:italic; margin:0; padding:0; border:0; max-width:1560px; text-indent:-0.4em;">“{slide.text}”</blockquote>
			{#if slide.attribution}<div style="font-family:var(--font-mono);color:var(--ink-500); font-size:24px; letter-spacing:0.04em; margin-top:48px;">{slide.attribution}</div>{/if}
		</div>
	{:else if slide.type === 'number'}
		<div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
			<div style="font-family:var(--font-display); font-size:300px; line-height:1; letter-spacing:-0.03em; font-weight:400; color:var(--chart-emphasis); font-feature-settings:'kern','lnum','tnum';">{slide.value}</div>
			<p style="font-family:var(--font-serif); font-size:44px; line-height:1.3; margin:36px 0 0; max-width:1400px;">{slide.label}</p>
			{#if slide.detail}<p style="font-family:var(--font-serif);color:var(--ink-700); font-size:30px; line-height:1.4; margin:20px 0 0; max-width:1400px;">{slide.detail}</p>{/if}
		</div>
		{#if slide.source}<div style="font-family:var(--font-mono);color:var(--ink-500); font-size:18px; letter-spacing:0.02em; position:absolute; right:80px; bottom:80px; max-width:900px; text-align:right;">{slide.source}</div>{/if}
	{:else if slide.type === 'text'}
		<div style="flex:none;">
			{#if k}<div style="font-family:var(--font-mono);color:var(--ink-500); font-size:20px; letter-spacing:0.12em; text-transform:uppercase; margin-bottom:24px;">{k}</div>{/if}
			<h2 style="font-family:var(--font-display); font-size:64px; line-height:1.1; letter-spacing:-0.012em; margin:0; font-weight:400; max-width:1600px;">{slide.title}</h2>
		</div>
		{#if slide.bodyHtml}<div class="slide-body" style="font-family:var(--font-serif);color:var(--ink-1000); flex:1; min-height:0; margin-top:44px; font-size:34px; line-height:1.4; max-width:1400px; columns:1;">{@html slide.bodyHtml}</div>{/if}
	{/if}
	{#if mark}
		<img src={mark} alt="Artificiality Institute" style="position:absolute; left:80px; bottom:80px; height:{slide.type === 'title' ? 40 : 30}px;" />
	{/if}
</section>

<style>
	.slide-body :global(p) { margin: 0 0 0.7em; }
	.slide-body :global(ul), .slide-body :global(ol) { margin: 0 0 0.7em; padding-left: 1.2em; }
	/* Said outright: an app's CSS reset (Tailwind's) removes list markers, and a slide's list needs them. */
	.slide-body :global(ul) { list-style: disc outside; }
	.slide-body :global(ol) { list-style: decimal outside; }
	.slide-body :global(li) { margin: 0 0 0.35em; }
	.slide-body :global(li::marker) { color: var(--chart-emphasis); }
	.slide-body :global(em) { font-style: italic; }
	.slide-body :global(strong) { font-weight: 600; }
	.slide-body :global(a) { color: inherit; text-decoration: underline; text-decoration-color: var(--chart-grid); }
</style>
