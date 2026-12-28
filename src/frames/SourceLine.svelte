<script lang="ts">
	/**
	 * The foot of every chart: publisher and dataset per source, then the publication's credit, the chart's
	 * id, optional pinned vintage (`data_as_of`), and on static/email/share frames, the licence and permalink.
	 */
	import type { Lineage } from '../types';
	import { getPublication } from '../publication';

	let {
		lineage,
		chartId = '',
		vintage = '',
		permalink = '',
		fontScale = 1,
		showLicense = false
	}: {
		lineage: Lineage;
		chartId?: string;
		/** Pinned vintage / data_as_of label (e.g. "2027.0"); falls back to latest snapshot vintage when shown on static frames. */
		vintage?: string;
		/** Explicit permalink printed on static/email/share frames; falls back to publication.permalinkBase + chartId. */
		permalink?: string;
		fontScale?: number;
		showLicense?: boolean;
	} = $props();

	const publication = getPublication();

	const resolvedVintage = $derived(
		vintage ||
			(showLicense
				? [...(lineage.snapshots ?? [])].map((s) => s.vintage).filter(Boolean).sort().pop() ?? ''
				: '')
	);

	const resolvedPermalink = $derived(
		permalink ||
			(showLicense && publication.permalinkBase && chartId
				? `${publication.permalinkBase.replace(/\/$/, '')}/${chartId}${resolvedVintage ? `?as_of=${encodeURIComponent(resolvedVintage)}` : ''}`
				: '')
	);

	const credit = $derived(
		[
			[
				publication.name,
				chartId ? `chart ${chartId}` : '',
				resolvedVintage ? `data as of ${resolvedVintage}` : ''
			]
				.filter(Boolean)
				.join(', '),
			showLicense ? publication.license : '',
			resolvedPermalink ? resolvedPermalink.replace(/^https?:\/\//, '') : ''
		]
			.filter(Boolean)
			.join(' · ')
	);

	function short(name: string, publisher: string) {
		const parts = name
			.split(/ \(| - |; |: /)
			.map((x) => x.trim())
			.filter(Boolean);
		return (parts.find((x) => x.toLowerCase() !== pub(publisher).toLowerCase()) ?? parts[0]) ?? name;
	}
	function pub(p: string) {
		return p.split(/ \(|; |\//)[0].trim();
	}
	const sources = $derived.by(() => {
		const byPub = new Map<string, string[]>();
		for (const s of lineage.sources) {
			const list = byPub.get(pub(s.publisher)) ?? [];
			const sn = short(s.dataset_name, s.publisher);
			if (!list.includes(sn)) list.push(sn);
			byPub.set(pub(s.publisher), list);
		}
		return [...byPub].map(([p, names]) => `${p}: ${names.join('; ')}`);
	});
</script>

<p
	style="font-family:var(--font-ui);color:var(--ink-500); font-size: {10.5 * fontScale}px; line-height: 1.4; margin: 0;"
>
	{#if sources.length}Source: {sources.join('; ')}.{/if}{credit
		? `${sources.length ? ' ' : ''}${credit.charAt(0).toUpperCase()}${credit.slice(1)}.`
		: ''}
</p>
