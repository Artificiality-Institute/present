# AGENTS.md — `@artificiality/present`

Read [CLAUDE.md](./CLAUDE.md) and [README.md](./README.md) first for repository structure, recipe conventions, and release rules. In addition, enforce the ecosystem-wide guardrails below on every change.

## Non-Negotiable Frontend, Design System & Ecosystem Rules

1. **Install `@artificiality/design-kit` and `@artificiality/present` — Never Fork or Copy Styles.**
   - Never hardcode hex colors (`#...`), RGB values, or custom `@font-face` blocks in components. Always reference chart roles (`src/palette.ts` → `--chart-*`) and semantic tokens (`var(--fg-1)`, `var(--bg)`, `var(--primary)`, `var(--border)`).
   - Never add app-specific file readers, parsers, pipelines, or secrets here. `present` turns prepared data into visual output and knows nothing about where data came from.

2. **Typography & Editorial Integrity.**
   - **Hedvig Letters Serif (`--font-display`) is strictly weight `400`, upright (`normal`), with `"liga" 0`.** Never apply `font-bold`, `font-semibold`, `<strong>`, `italic`, or `<em>` inside Hedvig; for inline emphasis inside a display headline, switch the emphasized span to `font-serif italic` (`Literata`).
   - Never render text smaller than `11px` on screen—including on mobile (`375px`) viewports.
   - Verify WCAG 2.2 AA contrast (`>= 4.5:1` for normal text, `>= 3.0:1` for graphical marks) across `--paper` (`#FAF8F2`) and all `[data-mood]` surfaces.

3. **Strict Svelte 5 Runes & Accessibility Discipline.**
   - Use Svelte 5 runes exclusively (`$props`, `$state`, `$derived`, `$derived.by`, `{#snippet}` / `{@render}`). Legacy Svelte 4 syntax (`export let`, `$:`, `<slot>`, `createEventDispatcher`, `svelte/store` `writable`) is forbidden.
   - Never copy reactive props into local `$state(...)` at initialization without reactivity, and never mutate `$state` inside `$effect` when `$derived` or an event callback expresses the intent.
   - Avoid `<!-- svelte-ignore a11y_... -->`; interactive marks and controls must support keyboard focus and screen-reader descriptions.
   - Any component rendering `{@html}` (such as `TextSlide.svelte`) must document clearly that callers are responsible for passing sanitized HTML (`safeMarkdown`).

4. **Lockfiles & Verification Before Done.**
   - `package-lock.json` must never contain `git+ssh://` URLs.
   - Run `npm run check` and `npm run build` cleanly before opening or updating any pull request.
