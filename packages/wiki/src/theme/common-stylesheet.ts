/**
 * What every look of the package starts from: colors that stay readable in light and dark whatever the
 * accent, the text of a page, and the menus that open over it. A look adds where each part goes. The
 * styles sit in a layer before the components', so a tag or an infobox keeps its own look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The styles before a look's own. A theme changes the properties on `:root`. */
export const COMMON_STYLESHEET = `@layer base, wiki, rmx;

@layer wiki {
	:root {
		--wiki-accent: #1d7a68;
		--wiki-measure: 42rem;
		--wiki-radius: 0.3125rem;
		--wiki-font: system-ui, sans-serif;
		--wiki-font-heading: var(--wiki-font);
		--wiki-font-code: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
		--wiki-image-size: auto;
		--wiki-image-rendering: auto;
	}

	/* The fill is light in both schemes, so the same dark ink is always readable on it. */
	:root:has(.wiki) {
		--wiki-page: light-dark(#fff, #16181c);
		--wiki-panel: light-dark(#eff1f4, #22252b);
		--wiki-line: light-dark(#d2d6dd, #3a3f48);
		--wiki-ink: light-dark(#1b1d21, #dfe2e8);
		--wiki-muted: light-dark(#51565f, #a8aeb9);
		--wiki-link: light-dark(oklch(from var(--wiki-accent) min(l, 0.45) min(c, 0.15) h), oklch(from var(--wiki-accent) max(l, 0.8) min(c, 0.12) h));
		--wiki-missing: light-dark(#a82a1d, #f2a199);
		--wiki-fill: oklch(from var(--wiki-accent) clamp(0.72, l, 0.86) min(c, 0.15) h);
		--wiki-on-fill: #17181c;
		color-scheme: light dark;
		background: var(--wiki-page);
		-webkit-text-size-adjust: 100%;
		text-size-adjust: 100%;
	}

	@media (prefers-reduced-motion: no-preference) {
		:root:has(.wiki) { scroll-behavior: smooth; }
	}

	body:has(.wiki) { margin: 0; }

	.wiki, .wiki *, .wiki ::before, .wiki ::after { box-sizing: border-box; }

	.wiki {
		min-block-size: 100dvh;
		background: var(--wiki-page);
		color: var(--wiki-ink);
		font: 400 1rem/1.6 var(--wiki-font);
		overflow-wrap: break-word;

		--wiki-gutter: max(1.25rem, env(safe-area-inset-left), env(safe-area-inset-right));
		--ui-neutral-fg: var(--wiki-muted);
		--ui-neutral-fg-emphasis: var(--wiki-ink);
		--ui-neutral-fg-muted: var(--wiki-muted);
		--ui-neutral-bg-tint: var(--wiki-panel);
		--ui-neutral-bg-tint-hover: color-mix(in oklab, var(--wiki-panel), var(--wiki-ink) 6%);
		--ui-neutral-bg-tint-pressed: color-mix(in oklab, var(--wiki-panel), var(--wiki-ink) 12%);
		--ui-neutral-border: var(--wiki-line);
		--ui-neutral-border-hover: var(--wiki-muted);
		--ui-neutral-border-strong: var(--wiki-muted);
		--ui-neutral-ring: var(--wiki-link);
		--ui-brand-fg: var(--wiki-link);
		--ui-brand-ring: var(--wiki-link);
		--ui-danger-fg: var(--wiki-missing);
		--ui-danger-border: var(--wiki-missing);
		--ui-danger-bg-tint: color-mix(in oklab, var(--wiki-page), var(--wiki-missing) 10%);
		--ui-surface-raised: var(--wiki-page);
		--ui-radius-md: var(--wiki-radius);
	}

	.wiki :focus-visible { outline: 2px solid var(--wiki-focus, var(--wiki-link)); outline-offset: 2px; border-radius: 2px; }

	.wiki-name {
		display: inline-flex;
		align-items: center;
		min-block-size: 2.75rem;
		color: inherit;
		font: 700 1.0625rem/1.2 var(--wiki-font-heading);
		text-decoration: none;
	}

	.wiki-logo { display: block; inline-size: auto; max-block-size: 2.625rem; max-inline-size: 14rem; image-rendering: var(--wiki-image-rendering); }
	@media (min-width: 60rem) { .wiki-logo { max-block-size: 3.5rem; } }

	.wiki-tools { display: flex; align-items: center; gap: 0.25rem; margin-inline: -0.625rem; }
	.wiki-tools > button {
		--wiki-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z'/%3E%3Ccircle cx='12' cy='12' r='2.75'/%3E%3Cpath d='M4 20 20 4'/%3E%3C/svg%3E");
		position: relative;
		display: grid;
		place-items: center;
		inline-size: 2.75rem;
		block-size: 2.75rem;
		padding: 0 !important;
		border: 0;
		border-radius: var(--wiki-radius);
		background: none;
		color: inherit !important;
		cursor: pointer;
	}
	:root[data-wiki-spoilers="shown"] .wiki-spoilers { --wiki-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z'/%3E%3Ccircle cx='12' cy='12' r='2.75'/%3E%3C/svg%3E"); }
	.wiki-tools > .wiki-language { --wiki-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M3 12h18M12 3c2.5 2.6 3.75 5.6 3.75 9S14.5 18.4 12 21c-2.5-2.6-3.75-5.6-3.75-9S9.5 5.6 12 3Z'/%3E%3C/svg%3E"); }
	.wiki-tools > button:hover, .wiki-tools > button:has(+ :popover-open) { background: color-mix(in oklab, currentColor 14%, transparent); }
	.wiki-tools > button::before { content: ""; inline-size: 1.375rem; block-size: 1.375rem; background: currentColor; mask: var(--wiki-icon) center / contain no-repeat; }
	.wiki-tools > button > span {
		position: absolute;
		z-index: 2;
		inset: calc(100% + 0.25rem) 0 auto auto;
		padding: 0.375rem 0.625rem;
		border-radius: var(--wiki-radius);
		background: var(--wiki-ink);
		color: var(--wiki-page);
		font: 500 0.875rem/1.3 var(--wiki-font);
		white-space: nowrap;
		pointer-events: none;
	}
	.wiki-tools > button:not(:hover, :focus-visible) > span, .wiki-tools > button:has(+ :popover-open) > span { inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); }
	@media (hover: none) { .wiki-tools > button:not(:focus-visible) > span { inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); } }

	.wiki :is(.wiki-menu, .wiki-siblings) ul { margin: 0; padding: 0; list-style: none; }
	.wiki-menu a, .wiki-siblings a { color: inherit; text-decoration: none; }
	.wiki-menu a { display: flex; align-items: center; min-block-size: 2.75rem; }
	.wiki-menu a:hover, .wiki-siblings a:hover, .wiki-name:hover { text-decoration: underline; text-underline-offset: 0.25em; }
	.wiki-menu [aria-current], .wiki-siblings [aria-current] { font-weight: 700; }
	.wiki-siblings li a { display: flex; align-items: center; gap: 0.625rem; min-block-size: 2.75rem; }
	.wiki-siblings img { flex: none; inline-size: 2rem; block-size: 2rem; object-fit: contain; image-rendering: var(--wiki-image-rendering); }

	.wiki-title {
		margin: 0;
		min-inline-size: 0;
		font: 700 clamp(1.75rem, 1.4rem + 1.6vw, 2.25rem)/1.12 var(--wiki-font-heading);
		letter-spacing: -0.015em;
		text-wrap: balance;
	}

	.wiki-group, .wiki-group a { margin: 0; color: inherit; }

	.wiki-notice { margin: 0 0 1.15rem; padding: 0.75rem 1rem; border-radius: var(--wiki-radius); background: var(--wiki-panel); }
	.wiki-see { margin-block-end: 1.15rem; color: var(--wiki-muted); font-style: italic; }
	.wiki-see p { margin: 0; }

	.wiki-missing p:has(> .wiki-action) { margin-block-start: 1.5rem; }

	.wiki-text, .wiki-infobox { min-inline-size: 0; }
	.wiki-infobox img { inline-size: var(--wiki-image-size); max-block-size: 15rem; object-fit: contain; image-rendering: var(--wiki-image-rendering); }
	.wiki-content img { image-rendering: var(--wiki-image-rendering); }

	.wiki-footer { margin-block-start: 2.5rem; padding-block-start: 0.75rem; border-block-start: 1px solid var(--wiki-line); color: var(--wiki-muted); font-size: 0.875rem; }

	.wiki [data-wiki-cards] { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(9.5rem, 100%), 1fr)); gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
	.wiki [data-wiki-cards] > li { display: grid; margin: 0; }
	.wiki .wiki-content a[data-wiki-card] {
		--wiki-card-fill: oklch(from var(--wiki-card, var(--wiki-accent)) clamp(0.72, l, 0.86) min(c, 0.15) h);
		display: grid;
		align-content: end;
		gap: 0.625rem;
		padding: 0.875rem;
		background: var(--wiki-card-fill);
		color: var(--wiki-on-fill);
		font-weight: 700;
		line-height: 1.25;
		text-decoration: none;
	}
	.wiki .wiki-content a[data-wiki-card]:hover span { text-decoration: underline; text-underline-offset: 0.2em; }
	.wiki .wiki-content a[data-wiki-card] img { display: block; inline-size: 100%; block-size: 6.5rem; object-fit: contain; image-rendering: var(--wiki-image-rendering); }

	.wiki-hidden {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.wiki-contents-button {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		min-block-size: 2.75rem;
		padding: 0 1rem;
		border: 1px solid var(--wiki-line);
		border-radius: var(--wiki-radius);
		background: var(--wiki-page);
		color: var(--wiki-ink);
		font: 500 0.9375rem/1.2 var(--wiki-font);
		cursor: pointer;
	}

	.wiki-language { anchor-name: --wiki-language; }

	.wiki-contents-button::after {
		content: "";
		inline-size: 0.4rem;
		block-size: 0.4rem;
		border: solid currentColor;
		border-width: 0 1.5px 1.5px 0;
		rotate: 45deg;
		translate: 0 -0.12rem;
	}

	.wiki-contents-button:hover { border-color: var(--wiki-link); }

	.wiki-languages {
		min-inline-size: 11rem;
		padding: 0.375rem;
		border: 1px solid var(--wiki-line);
		border-radius: var(--wiki-radius);
		background: var(--wiki-page);
		color: var(--wiki-ink);
		box-shadow: 0 0.75rem 2rem rgb(0 0 0 / 0.18);
		list-style: none;
	}

	@supports (position-area: block-end) {
		.wiki-languages {
			inset: auto;
			margin: 0.375rem 0;
			position-anchor: --wiki-language;
			position-area: block-end span-inline-end;
			position-try-fallbacks: flip-inline, flip-block, flip-block flip-inline;
		}
	}

	.wiki-choice {
		display: flex;
		align-items: center;
		min-block-size: 2.75rem;
		padding-inline: 0.75rem;
		border-radius: calc(var(--wiki-radius) - 0.125rem);
		color: inherit;
		text-decoration: none;
	}

	.wiki-choice:hover { background: var(--wiki-panel); }
	.wiki-choice[aria-current] { color: var(--wiki-link); font-weight: 600; }

	.wiki-contents-button {
		position: fixed;
		inset-block-end: max(1rem, env(safe-area-inset-bottom));
		inset-inline-end: max(1rem, env(safe-area-inset-right));
		z-index: 1;
		box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.16);
	}

	.wiki-contents-button::after { rotate: 225deg; translate: 0 0.12rem; }

	.wiki-contents {
		color: var(--wiki-ink);
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	.wiki-contents[popover]:popover-open {
		position: fixed;
		inset: auto max(1rem, env(safe-area-inset-right)) calc(max(1rem, env(safe-area-inset-bottom)) + 3.25rem) auto;
		inline-size: min(22rem, calc(100vw - 2rem));
		max-block-size: 55dvh;
		margin: 0;
		padding: 1rem;
		overflow-y: auto;
		overscroll-behavior: contain;
		border: 1px solid var(--wiki-line);
		border-radius: var(--wiki-radius);
		background: var(--wiki-page);
		box-shadow: 0 0.75rem 2rem rgb(0 0 0 / 0.22);
	}

	.wiki-contents-title { margin: 0 0 0.5rem; font-weight: 600; }

	.wiki-contents ol { margin: 0; padding: 0; list-style: none; }

	.wiki-contents a {
		position: relative;
		display: block;
		padding-block: 0.4rem;
		color: var(--wiki-muted);
		text-decoration: none;
	}

	.wiki-contents li li a { padding-inline-start: 0.75rem; }
	.wiki-contents a:hover { color: var(--wiki-link); }
	.wiki-contents > ol { scroll-target-group: auto; }

	@supports selector(a:target-current) {
		.wiki-contents a:target-current { color: var(--wiki-link); font-weight: 600; }
	}

	.wiki-content > * { margin-block: 0 1.15rem; }
	.wiki-content > :last-child { margin-block-end: 0; }

	.wiki-content :is(h2, h3, h4) {
		scroll-margin-block-start: 1.5rem;
		font-family: var(--wiki-font-heading);
		line-height: 1.25;
		text-wrap: balance;
	}

	.wiki-content > h2 { margin-block: 1.9rem 0.6rem; font-size: 1.4375rem; font-weight: 700; letter-spacing: -0.01em; }
	.wiki-content > h3 { margin-block: 1.5rem 0.5rem; font-size: 1.1875rem; font-weight: 700; }
	.wiki-content > h4 { margin-block: 1.5rem 0.4rem; font-size: 1rem; font-weight: 700; }
	.wiki-content > :first-child { margin-block-start: 0; }

	.wiki-content a:not([class]), .wiki-see a:not([class]), .wiki-missing a:not([class]) {
		color: var(--wiki-link);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}

	.wiki-content a:not([class]):hover, .wiki-see a:not([class]):hover, .wiki-missing a:not([class]):hover { text-decoration-thickness: 2px; }

	.wiki-content > :is(ul, ol) { padding-inline-start: 1.4rem; list-style: revert; }
	.wiki-content > :is(ul, ol) li + li { margin-block-start: 0.35rem; }
	.wiki-content > :is(ul, ol) li > p { margin-block: 0; }
	.wiki-content > :is(ul, ol) li > p + p { margin-block-start: 0.6rem; }
	.wiki-content > :is(ul, ol) ::marker { color: var(--wiki-link); }

	.wiki-content > blockquote {
		margin-inline: 0;
		padding-inline-start: 1.25rem;
		border-inline-start: 1px solid var(--wiki-line);
		color: var(--wiki-muted);
		font-style: italic;
	}

	.wiki-content img { max-inline-size: 100%; block-size: auto; }

	.wiki-content code { font-family: var(--wiki-font-code); font-size: 0.875em; }
	.wiki-content :not(pre) > code { padding: 0.1em 0.35em; border-radius: 0.25rem; background: var(--wiki-panel); }

	.wiki-content > div > pre {
		padding: 1rem;
		overflow-x: auto;
		border: 1px solid var(--wiki-line);
		border-radius: var(--wiki-radius);
		background: var(--wiki-panel);
		line-height: 1.55;
	}

	.wiki-content > hr { margin-block: 2.5rem; border: 0; border-block-start: 1px solid var(--wiki-line); }

	.wiki-content > table {
		display: block;
		inline-size: fit-content;
		max-inline-size: 100%;
		overflow-x: auto;
		border-collapse: collapse;
		font-size: 0.9375rem;
		line-height: 1.45;
		font-variant-numeric: tabular-nums;
	}

	.wiki-content > table :is(th, td) {
		min-inline-size: 5rem;
		padding: 0.55rem 1.25rem 0.55rem 0;
		border-block-end: 1px solid var(--wiki-line);
		overflow-wrap: normal;
		text-align: start;
		vertical-align: top;
	}

	.wiki-content > table th { color: var(--wiki-muted); font-weight: 600; }

	.wiki-elsewhere { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; margin-block: 0.5rem 0; padding: 0; list-style: none; }
	.wiki-elsewhere a { display: inline-block; padding-block: 0.5rem; }

	.wiki-action {
		display: inline-flex;
		align-items: center;
		min-block-size: 2.75rem;
		padding-inline: 1.25rem;
		border-radius: var(--wiki-radius);
		background: var(--wiki-link);
		color: var(--wiki-page);
		font-weight: 600;
		text-decoration: none;
	}

	@media print {
		.wiki { min-block-size: 0; }
		.wiki-menu, .wiki-tools, .wiki-siblings, .wiki-pager, .wiki-contents, .wiki-contents-button { display: none; }
	}
}`;
