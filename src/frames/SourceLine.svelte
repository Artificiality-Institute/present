<script lang="ts">
	/**
	 * The foot of every chart: publisher and dataset per source, then the publication's credit, the chart's
	 * id and, on share frames, the licence. The publication is declared once by the app (setPublication).
	 */
	import type { Lineage } from '../types';
	import { getPublication } from '../publication';
	let { lineage, chartId = '', fontScale = 1, showLicense = false }: { lineage: Lineage; chartId?: string; fontScale?: number; showLicense?: boolean } = $props();
	const publication = getPublication();
	// "Oregon AI Index, chart btos-firm-adoption · CC BY 4.0": each part only when there is one
	const credit = $derived(
		[[publication.name, chartId ? `chart ${chartId}` : ''].filter(Boolean).join(', '), showLicense ? publication.license : ''].filter(Boolean).join(' · ')
	);
	/** Short names for the foot of a chart: publisher once, dataset names cut at their first qualifier. The lineage panel has the long form. */
	function short(name: string, publisher: string) {
		const parts = name.split(/ \(| - |; |: /).map((x) => x.trim()).filter(Boolean);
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

<p style="font-family:var(--font-ui);color:var(--ink-500); font-size: {10.5 * fontScale}px; line-height: 1.4; margin: 0;">
	Source: {sources.join('; ')}.{credit ? ` ${credit.charAt(0).toUpperCase()}${credit.slice(1)}.` : ''}
</p>
