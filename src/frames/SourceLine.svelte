<script lang="ts">
	/** The foot of every chart: publisher and dataset per source, vintage, then the Index's credit and licence. */
	import type { Lineage } from '../types';
	let { lineage, chartId, fontScale = 1, showLicense = false }: { lineage: Lineage; chartId: string; fontScale?: number; showLicense?: boolean } = $props();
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

<p class="font-ui text-ink-500" style="font-size: {10.5 * fontScale}px; line-height: 1.4; margin: 0;">
	Source: {sources.join('; ')}. Oregon AI Index, chart {chartId}{showLicense ? ' · CC BY 4.0' : ''}.
</p>
