<script lang="ts">
	/**
	 * Built-in controls for exploring a chart's period, switching between Chart and Table view,
	 * and returning to the authored view.
	 */
	import type { ChartDefinition, ChartState, Row } from '../types';
	import { defaultState, isAuthored, onePeriod } from '../state';
	import { periodLabel } from '../format';

	let {
		def,
		rows,
		state = $bindable<ChartState>()
	}: {
		def: ChartDefinition;
		rows: Row[];
		state: ChartState;
	} = $props();

	const periods = $derived(
		def.explore.periods?.length
			? def.explore.periods
			: [...new Set(rows.map((r) => r.period))].sort()
	);
	const showPeriodPicker = $derived(onePeriod(def.recipe) && periods.length > 1);
	const authored = $derived(isAuthored(def, state));

	function reset() {
		state = defaultState(def);
	}
</script>

<div
	style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px 14px; margin-bottom:10px; font-family:var(--font-ui); font-size:12.5px; color:var(--ink-700);"
>
	<div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
		{#if showPeriodPicker}
			<label style="display:inline-flex; align-items:center; gap:6px;">
				<span style="font-family:var(--font-mono); font-size:11px; text-transform:uppercase; letter-spacing:0.12em; color:var(--ink-500);">Period</span>
				<select
					value={state.period}
					onchange={(e) => (state = { ...state, period: (e.currentTarget as HTMLSelectElement).value })}
					style="padding:3px 8px; border:1px solid var(--border-strong, #B8B6AE); border-radius:6px; background:var(--paper, #FAF8F2); color:var(--ink-1000); font:inherit;"
				>
					{#each periods as p (p)}
						<option value={p}>{periodLabel(p)}</option>
					{/each}
				</select>
			</label>
		{/if}

		{#if !authored}
			<button
				type="button"
				onclick={reset}
				style="background:none; border:0; padding:0; color:var(--primary, #054364); text-decoration:underline; cursor:pointer; font:inherit;"
			>
				Back to authored view
			</button>
		{/if}
	</div>

	<div
		role="group"
		aria-label="Display mode"
		style="display:inline-flex; padding:2px; border:1px solid var(--border, #D9D6CC); border-radius:999px; background:var(--paper-soft, #F4F1E8);"
	>
		<button
			type="button"
			aria-pressed={state.view === 'chart'}
			onclick={() => (state = { ...state, view: 'chart' })}
			style="padding:3px 10px; border:0; border-radius:999px; cursor:pointer; font:inherit; background:{state.view === 'chart' ? 'var(--ink-1000)' : 'transparent'}; color:{state.view === 'chart' ? 'var(--paper)' : 'var(--ink-700)'};"
		>
			Chart
		</button>
		<button
			type="button"
			aria-pressed={state.view === 'table'}
			onclick={() => (state = { ...state, view: 'table' })}
			style="padding:3px 10px; border:0; border-radius:999px; cursor:pointer; font:inherit; background:{state.view === 'table' ? 'var(--ink-1000)' : 'transparent'}; color:{state.view === 'table' ? 'var(--paper)' : 'var(--ink-700)'};"
		>
			Table
		</button>
	</div>
</div>
