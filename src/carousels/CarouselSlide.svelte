<script lang="ts">
	/**
	 * Unified, XSS-safe social & editorial carousel slide renderer (`@artificiality/present/carousels`).
	 * Uses pure semantic design-kit tokens (`[data-palette]` + `[data-mood]`), renders `**bold**` and
	 * `*italic*` via typed spans (switching inline emphasis inside Hedvig display headings to `Literata`
	 * italic so Hedvig never synthesizes faux bold/italic), and supports both pixel-exact export and
	 * fluid responsive preview scaling.
	 */
	import {
		parseCarouselInline,
		type CarouselInlineSpan,
		type CarouselPost,
		type CarouselSlideData
	} from './parse';
	import { CAROUSEL_FRAMES, type CarouselFrame } from './frames';

	let {
		post,
		slide,
		frame = CAROUSEL_FRAMES.portrait,
		index = 0,
		total = 1,
		assets = {},
		brandLabel = 'Artificiality Institute',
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

	const onPaper = $derived(slide.mood === 'paper');
	const markSrc = $derived(onPaper ? wordmarkOnPaperSrc : wordmarkInverseSrc);
	const source = $derived(slide.source ?? post.source);
	const isLink = (t: string) => /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(t.trim());
	const closingLink = $derived(
		slide.body.find(isLink) ?? post.url ?? 'artificialityinstitute.org'
	);
	const closingRest = $derived(slide.body.filter((t) => t !== closingLink));
	const imageName = $derived(slide.image?.src ?? '');
	const imageSrc = $derived(
		assets[imageName] ??
			(/^(https?:)?\/\//.test(imageName) || imageName.startsWith('/') ? imageName : undefined)
	);
	const imageHasText = $derived(Boolean(slide.heading) || slide.body.length > 0);
</script>

{#snippet proseSpans(spans: CarouselInlineSpan[])}
	{#each spans as sp, i (i)}
		{#if sp.kind === 'bold'}
			<strong>{sp.text}</strong>
		{:else if sp.kind === 'italic'}
			<em>{sp.text}</em>
		{:else}
			{sp.text}
		{/if}
	{/each}
{/snippet}

{#snippet displaySpans(spans: CarouselInlineSpan[])}
	{#each spans as sp, i (i)}
		{#if sp.kind === 'italic' || sp.kind === 'bold'}
			<span class="cs-display-em">{sp.text}</span>
		{:else}
			{sp.text}
		{/if}
	{/each}
{/snippet}

<div
	class="cs-slide"
	data-palette={post.palette}
	data-mood={slide.mood}
	data-frame={frame.id}
	style="width:{frame.w}px;height:{frame.h}px;--u:{frame.u}"
>
	<header class="cs-header">
		{#if post.numbers === 'big' && total > 1}
			<div class="cs-number" aria-label="Slide {index + 1} of {total}">
				<span class="cs-num-n">{index + 1}</span><span class="cs-num-of">/{total}</span>
			</div>
		{/if}
		<div class="cs-eyebrow">{slide.eyebrow ?? ''}</div>
		{#if markSrc}
			<img class="cs-mark-img" src={markSrc} alt={brandLabel} />
		{:else}
			<span class="cs-mark-text">{brandLabel}</span>
		{/if}
	</header>

	<main class="cs-main">
		{#if slide.type === 'title'}
			<div class="cs-title">
				{#if slide.heading}
					<h1>{@render displaySpans(parseCarouselInline(slide.heading))}</h1>
				{/if}
				{#each slide.body as p, idx (idx)}
					<p class="cs-lede">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
			</div>
		{:else if slide.type === 'statement'}
			<div class="cs-statement">
				{#if slide.heading}
					<h2>{@render displaySpans(parseCarouselInline(slide.heading))}</h2>
				{/if}
				{#each slide.body as p, idx (idx)}
					<p class="cs-body-p">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
			</div>
		{:else if slide.type === 'number'}
			<div class="cs-big-number">
				<div class="cs-big-val">{slide.heading}</div>
				{#each slide.body as p, idx (idx)}
					<p class="cs-big-p">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
			</div>
		{:else if slide.type === 'quote'}
			<figure class="cs-quote">
				<blockquote>
					{@render proseSpans(parseCarouselInline(slide.quote ?? slide.heading ?? ''))}
				</blockquote>
				{#if slide.attribution}
					<figcaption>{@render proseSpans(parseCarouselInline(slide.attribution))}</figcaption>
				{/if}
				{#each slide.body as p, idx (idx)}
					<p class="cs-quote-p">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
			</figure>
		{:else if slide.type === 'list'}
			<div class="cs-list">
				{#if slide.heading}
					<h2>{@render displaySpans(parseCarouselInline(slide.heading))}</h2>
				{/if}
				{#each slide.body as p, idx (idx)}
					<p class="cs-list-intro">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
				<ol>
					{#each slide.items as item, i (i)}
						<li>
							<span class="cs-list-idx">{String(i + 1).padStart(2, '0')}</span>
							<span>{@render proseSpans(parseCarouselInline(item))}</span>
						</li>
					{/each}
				</ol>
				{#each slide.after as p, idx (idx)}
					<p class="cs-list-after">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
			</div>
		{:else if slide.type === 'closing'}
			<div class="cs-closing">
				{#if slide.heading}
					<h2>{@render displaySpans(parseCarouselInline(slide.heading))}</h2>
				{/if}
				<div class="cs-closing-link">{closingLink}</div>
				{#each closingRest as p, idx (idx)}
					<p class="cs-closing-p">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
			</div>
		{:else if slide.type === 'image'}
			<div class="cs-picture {imageHasText ? 'cs-picture-has-text' : ''}">
				<div class="cs-picture-frame">
					{#if imageSrc}
						<img src={imageSrc} alt={slide.image?.alt ?? ''} />
					{:else}
						<div class="cs-picture-missing">
							<span>{imageName}</span>
							<span class="cs-picture-hint">attach this image</span>
						</div>
					{/if}
				</div>
				{#if slide.heading}
					<h2>{@render displaySpans(parseCarouselInline(slide.heading))}</h2>
				{/if}
				{#each slide.body as p, idx (idx)}
					<p class="cs-body-p">{@render proseSpans(parseCarouselInline(p))}</p>
				{/each}
				{#if !imageHasText && slide.image?.alt}
					<p class="cs-picture-caption">
						{@render proseSpans(parseCarouselInline(slide.image.alt))}
					</p>
				{/if}
			</div>
		{/if}
	</main>

	<footer class="cs-footer">
		{#if source}<div class="cs-source">{source}</div>{/if}
		<div class="cs-meta">
			<span class="cs-credit">{post.credit}</span>
			<span class="cs-right">
				{#if post.numbers === 'small' && total > 1}
					<span class="cs-page">{index + 1} / {total}</span>
				{/if}
				{#if post.license}<span>{post.license}</span>{/if}
			</span>
		</div>
	</footer>
</div>

<style>
	.cs-slide {
		position: relative;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		padding: calc(72px * var(--u)) calc(80px * var(--u));
		background: var(--bg);
		color: var(--fg-1);
		font-family: var(--font-serif);
		overflow: hidden;
		-webkit-font-smoothing: antialiased;
	}
	.cs-slide[data-frame='card'] {
		padding: calc(56px * var(--u)) calc(72px * var(--u));
	}
	.cs-header,
	.cs-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: calc(24px * var(--u));
	}
	.cs-footer {
		display: flex;
		flex-direction: column;
		gap: calc(14px * var(--u));
		flex: none;
	}
	.cs-number {
		display: flex;
		align-items: baseline;
		gap: calc(6px * var(--u));
		font-family: var(--font-display);
		line-height: 1;
		letter-spacing: -0.03em;
		color: var(--fg-3);
		flex: none;
		margin-right: calc(8px * var(--u));
	}
	.cs-num-n {
		font-size: calc(132px * var(--u));
	}
	.cs-num-of {
		font-family: var(--font-mono);
		font-size: calc(26px * var(--u));
		letter-spacing: 0.04em;
	}
	.cs-eyebrow {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.cs-eyebrow,
	.cs-source,
	.cs-meta {
		font-family: var(--font-mono);
		font-size: calc(22px * var(--u));
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-3);
		white-space: nowrap;
	}
	.cs-source {
		text-transform: none;
		letter-spacing: 0.02em;
		white-space: normal;
		line-height: 1.3;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.cs-right {
		display: flex;
		gap: calc(28px * var(--u));
		flex: none;
	}
	.cs-credit,
	.cs-page {
		text-transform: none;
		letter-spacing: 0.04em;
		color: var(--fg-2);
	}
	.cs-mark-img {
		height: calc(36px * var(--u));
		flex: none;
	}
	.cs-mark-text {
		font-family: var(--font-display);
		font-size: calc(30px * var(--u));
		color: var(--fg-2);
		flex: none;
	}
	.cs-main {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 0;
		padding: calc(40px * var(--u)) 0;
	}
	/* Inline emphasis inside Hedvig display headings switches to Literata italic (Rule #2). */
	.cs-display-em {
		font-family: var(--font-serif);
		font-style: italic;
		font-weight: 400;
	}
	h1,
	h2 {
		font-family: var(--font-display);
		font-weight: 400;
		font-style: normal;
		font-synthesis: none;
		color: var(--fg-1);
		text-wrap: balance;
	}
	.cs-title h1 {
		font-size: calc(104px * var(--u));
		line-height: 1.04;
		letter-spacing: -0.025em;
		margin: 0 0 calc(40px * var(--u));
	}
	.cs-lede {
		font-size: calc(38px * var(--u));
		line-height: 1.3;
		font-style: italic;
		color: var(--fg-2);
		margin: 0 0 calc(16px * var(--u));
		max-width: 90%;
		text-wrap: pretty;
	}
	.cs-statement h2 {
		font-size: calc(80px * var(--u));
		line-height: 1.08;
		letter-spacing: -0.02em;
		margin: 0 0 calc(36px * var(--u));
	}
	.cs-body-p {
		font-size: calc(36px * var(--u));
		line-height: 1.4;
		color: var(--fg-2);
		margin: 0 0 calc(20px * var(--u));
		max-width: 92%;
		text-wrap: pretty;
	}
	.cs-big-val {
		font-family: var(--font-display);
		font-size: calc(300px * var(--u));
		line-height: 0.95;
		letter-spacing: -0.04em;
		color: var(--fg-1);
		font-feature-settings: 'lnum', 'tnum';
		margin: 0 0 calc(36px * var(--u)) calc(-8px * var(--u));
	}
	.cs-big-p {
		font-size: calc(40px * var(--u));
		line-height: 1.35;
		color: var(--fg-2);
		margin: 0 0 calc(16px * var(--u));
		max-width: 85%;
		text-wrap: pretty;
	}
	.cs-quote {
		margin: 0;
	}
	.cs-quote blockquote {
		font-family: var(--font-serif);
		font-style: italic;
		font-weight: 300;
		font-size: calc(64px * var(--u));
		line-height: 1.22;
		letter-spacing: -0.01em;
		color: var(--fg-1);
		border-left: calc(6px * var(--u)) solid var(--accent-warm);
		padding-left: calc(40px * var(--u));
		margin: 0 0 calc(36px * var(--u));
		text-wrap: balance;
	}
	.cs-quote figcaption {
		font-family: var(--font-mono);
		font-size: calc(24px * var(--u));
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-3);
		padding-left: calc(46px * var(--u));
	}
	.cs-quote-p {
		font-size: calc(32px * var(--u));
		line-height: 1.4;
		color: var(--fg-2);
		margin: calc(24px * var(--u)) 0 0 calc(46px * var(--u));
	}
	.cs-list h2 {
		font-size: calc(64px * var(--u));
		line-height: 1.1;
		letter-spacing: -0.02em;
		margin: 0 0 calc(32px * var(--u));
	}
	.cs-list-intro {
		font-size: calc(32px * var(--u));
		line-height: 1.4;
		color: var(--fg-2);
		margin: 0 0 calc(24px * var(--u));
	}
	.cs-list-after {
		font-size: calc(32px * var(--u));
		line-height: 1.4;
		color: var(--fg-1);
		margin: calc(32px * var(--u)) 0 0;
	}
	.cs-list ol {
		list-style: none;
		margin: calc(12px * var(--u)) 0 0;
		padding: 0;
	}
	.cs-list li {
		display: flex;
		gap: calc(28px * var(--u));
		align-items: baseline;
		font-size: calc(38px * var(--u));
		line-height: 1.3;
		color: var(--fg-1);
		padding: calc(22px * var(--u)) 0;
		border-top: 1px solid var(--border);
		text-wrap: pretty;
	}
	.cs-list li:last-child {
		border-bottom: 1px solid var(--border);
	}
	.cs-list-idx {
		font-family: var(--font-mono);
		font-size: calc(22px * var(--u));
		letter-spacing: 0.06em;
		color: var(--accent-warm);
		flex: none;
		min-width: calc(44px * var(--u));
	}
	.cs-closing h2 {
		font-size: calc(88px * var(--u));
		line-height: 1.05;
		letter-spacing: -0.025em;
		margin: 0 0 calc(40px * var(--u));
	}
	.cs-closing-link {
		font-family: var(--font-mono);
		font-size: calc(32px * var(--u));
		letter-spacing: 0.02em;
		color: var(--fg-1);
		border-top: calc(3px * var(--u)) solid var(--accent-warm);
		padding-top: calc(24px * var(--u));
		display: inline-block;
	}
	.cs-closing-p {
		font-size: calc(32px * var(--u));
		line-height: 1.4;
		color: var(--fg-2);
		margin: calc(28px * var(--u)) 0 0;
	}
	.cs-picture {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
	}
	.cs-picture-frame {
		flex: 1;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.cs-picture-has-text .cs-picture-frame {
		flex: 0 1 auto;
		max-height: 55%;
	}
	.cs-picture img {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
		filter: drop-shadow(
			0 calc(12px * var(--u)) calc(24px * var(--u))
				color-mix(in oklab, var(--ink-900) 14%, transparent)
		);
		border-radius: calc(4px * var(--u));
	}
	.cs-picture h2 {
		font-size: calc(56px * var(--u));
		line-height: 1.1;
		letter-spacing: -0.02em;
		margin: calc(48px * var(--u)) 0 calc(20px * var(--u));
	}
	.cs-picture-missing {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: calc(12px * var(--u));
		width: 70%;
		aspect-ratio: 4 / 3;
		border: calc(2px * var(--u)) dashed var(--border-strong);
		border-radius: calc(8px * var(--u));
		font-family: var(--font-mono);
		font-size: calc(24px * var(--u));
		color: var(--fg-3);
	}
	.cs-picture-hint {
		font-size: calc(18px * var(--u));
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	.cs-picture-caption {
		font-family: var(--font-mono);
		font-size: calc(22px * var(--u));
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-3);
		text-align: center;
		margin: calc(32px * var(--u)) 0 0;
	}
</style>
