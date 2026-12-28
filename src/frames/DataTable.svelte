<script lang="ts">
	/**
	 * Accessible semantic HTML table of a chart's observations, either folded inside a quiet
	 * `<details>` disclosure beneath the chart (`collapsible: true`) or visually hidden (`srOnly: true`)
	 * so screen-reader and keyboard users always have the exact underlying numbers.
	 */
	import type { ChartDefinition, Row } from '../types';
	import { fmt, periodLabel } from '../format';
	import { entityName } from '../state';

	let {
		def,
		rows,
		caption = '',
		collapsible = false,
		open = false,
		srOnly = false
	}: {
		def: ChartDefinition;
		rows: Row[];
		caption?: string;
		collapsible?: boolean;
		open?: boolean;
		srOnly?: boolean;
	} = $props();

	const unit = $derived(rows[0]?.unit ?? '');
	const sorted = $derived(
		[...rows].sort(
			(a, b) => a.period.localeCompare(b.period) || entityName(def, a.entity).localeCompare(entityName(def, b.entity))
		)
	);
	const hasPart = $derived(Boolean(def.data.parts));
</script>

{#snippet tableMarkup()}
	<div style="overflow-x:auto;">
		<table
			style="width:100%; border-collapse:collapse; font-family:var(--font-ui); font-size:13px; color:var(--ink-1000);"
		>
			<caption
				style="text-align:left; font-family:var(--font-serif); font-size:13px; color:var(--ink-700); padding-bottom:6px;"
			>
				{caption || def.claim}
			</caption>
			<thead>
				<tr style="border-bottom:1px solid var(--border, #D9D6CC); background:var(--paper-soft, #F4F1E8);">
					<th scope="col" style="text-align:left; padding:6px 8px; font-family:var(--font-mono); font-size:11px; text-transform:uppercase; letter-spacing:0.1em; color:var(--ink-500);">Entity</th>
					<th scope="col" style="text-align:left; padding:6px 8px; font-family:var(--font-mono); font-size:11px; text-transform:uppercase; letter-spacing:0.1em; color:var(--ink-500);">Period</th>
					{#if hasPart}
						<th scope="col" style="text-align:left; padding:6px 8px; font-family:var(--font-mono); font-size:11px; text-transform:uppercase; letter-spacing:0.1em; color:var(--ink-500);">{def.data.parts}</th>
					{/if}
					<th scope="col" style="text-align:right; padding:6px 8px; font-family:var(--font-mono); font-size:11px; text-transform:uppercase; letter-spacing:0.1em; color:var(--ink-500);">Value</th>
				</tr>
			</thead>
			<tbody>
				{#each sorted as r, i (`${r.entity}|${r.period}|${i}`)}
					<tr style="border-bottom:1px solid var(--border, #D9D6CC);">
						<td style="padding:6px 8px; font-weight:{r.entity === def.emphasis.entity ? 600 : 400};">{entityName(def, r.entity)}</td>
						<td style="padding:6px 8px; font-family:var(--font-mono); font-size:12px; color:var(--ink-700);">{periodLabel(r.period)}</td>
						{#if hasPart}
							<td style="padding:6px 8px;">{def.data.parts ? (r.dims[def.data.parts] ?? '') : ''}</td>
						{/if}
						<td style="padding:6px 8px; text-align:right; font-family:var(--font-mono); font-size:12px;">{fmt(r.value, r.unit || unit)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

{#if srOnly}
	<div
		style="position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0;"
	>
		{@render tableMarkup()}
	</div>
{:else if collapsible}
	<details {open} style="margin-top:10px;">
		<summary
			style="cursor:pointer; font-family:var(--font-mono); font-size:11px; text-transform:uppercase; letter-spacing:0.12em; color:var(--ink-500);"
		>
			Table ({sorted.length} rows)
		</summary>
		<div style="margin-top:8px;">
			{@render tableMarkup()}
		</div>
	</details>
{:else}
	{@render tableMarkup()}
{/if}
