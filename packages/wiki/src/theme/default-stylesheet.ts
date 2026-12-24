/**
 * The look of the package. Every color comes from `--wiki-accent`, so one setting gives a wiki its own
 * atmosphere, readable in light and dark whatever the color. A theme changes the properties on `:root`.
 * The styles sit in a layer before the components', so a tag or an infobox keeps its own look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The styles of the default templates and of the text inside them. */
export const DEFAULT_STYLESHEET = `@layer base, wiki, rmx;

@layer wiki {
	:root {
		--wiki-accent: #1d7a68;
		--wiki-measure: 42rem;
		--wiki-radius: 0.5rem;
		--wiki-font: system-ui, sans-serif;
		--wiki-font-heading: "Avenir Next", "Segoe UI Variable Display", system-ui, sans-serif;
		--wiki-font-code: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
	}

	:root:has(.wiki) {
		--wiki-page: light-dark(color-mix(in oklab, var(--wiki-accent) 3%, #fcfcfc), color-mix(in oklab, var(--wiki-accent) 7%, #111315));
		--wiki-panel: light-dark(color-mix(in oklab, var(--wiki-accent) 8%, #fafafa), color-mix(in oklab, var(--wiki-accent) 12%, #1b1e21));
		--wiki-line: light-dark(color-mix(in oklab, var(--wiki-accent) 22%, #d9dbdd), color-mix(in oklab, var(--wiki-accent) 22%, #33383c));
		--wiki-ink: light-dark(#1c2022, #dfe3e5);
		--wiki-muted: light-dark(#535b5f, #a3acb1);
		--wiki-link: light-dark(oklch(from var(--wiki-accent) min(l, 0.47) min(c, 0.15) h), oklch(from var(--wiki-accent) max(l, 0.8) min(c, 0.12) h));
		--wiki-missing: light-dark(#b3261e, #f2a199);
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
		position: relative;
		isolation: isolate;
		min-block-size: 100dvh;
		padding-inline: max(1.25rem, env(safe-area-inset-left)) max(1.25rem, env(safe-area-inset-right));
		padding-block-end: 6rem;
		background: var(--wiki-page);
		color: var(--wiki-ink);
		font: 400 1rem/1.7 var(--wiki-font);
		overflow-wrap: break-word;
	}

	/* Squared map paper behind the title, fading into the page. */
	.wiki::before {
		content: "";
		position: absolute;
		inset: 0 0 auto;
		z-index: -1;
		block-size: 17rem;
		background:
			linear-gradient(var(--wiki-line) 1px, transparent 1px) 0 -1px / 2rem 2rem,
			linear-gradient(90deg, var(--wiki-line) 1px, transparent 1px) -1px 0 / 2rem 2rem;
		mask-image: linear-gradient(rgb(0 0 0 / 0.4), transparent);
		pointer-events: none;
	}

	.wiki :focus-visible {
		outline: 2px solid var(--wiki-link);
		outline-offset: 3px;
		border-radius: 2px;
	}

	.wiki-bar, .wiki-article, .wiki-missing {
		max-inline-size: 80rem;
		margin-inline: auto;
	}

	.wiki-bar { display: flex; padding-block: 1rem; }

	.wiki-name {
		display: inline-flex;
		align-items: center;
		gap: 0.7rem;
		min-block-size: 2.75rem;
		color: var(--wiki-ink);
		font: 600 1rem/1.3 var(--wiki-font-heading);
		text-decoration: none;
	}

	.wiki-name:not(:has(.wiki-logo))::before {
		content: "";
		flex: none;
		inline-size: 0.65rem;
		block-size: 0.65rem;
		background: var(--wiki-accent);
		rotate: 45deg;
	}

	.wiki-name:hover { color: var(--wiki-link); }

	.wiki-logo { display: block; max-block-size: 2.75rem; max-inline-size: 14rem; }

	.wiki-article {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: 1.75rem;
	}

	.wiki-header { padding-block-start: 1.25rem; }

	.wiki-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.25rem; }

	.wiki-title {
		margin: 0;
		min-inline-size: 0;
		font: 700 clamp(2rem, 1.5rem + 2.2vw, 2.75rem)/1.12 var(--wiki-font-heading);
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.wiki-home .wiki-title { font-size: clamp(2.25rem, 1.5rem + 3.4vw, 3.5rem); }

	.wiki-hidden {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.wiki-language, .wiki-contents-button {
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

	.wiki-language::after, .wiki-contents-button::after {
		content: "";
		inline-size: 0.4rem;
		block-size: 0.4rem;
		border: solid currentColor;
		border-width: 0 1.5px 1.5px 0;
		rotate: 45deg;
		translate: 0 -0.12rem;
	}

	.wiki-language:hover, .wiki-contents-button:hover { border-color: var(--wiki-link); }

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
			position-try-fallbacks: flip-inline;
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

	.wiki-notice {
		max-inline-size: var(--wiki-measure);
		margin: 1.25rem 0 0;
		padding: 0.75rem 1rem;
		border: 1px solid var(--wiki-line);
		border-radius: var(--wiki-radius);
		background: var(--wiki-panel);
	}

	.wiki-see {
		max-inline-size: var(--wiki-measure);
		margin-block-start: 1rem;
		color: var(--wiki-muted);
		font-style: italic;
	}

	.wiki-see p { margin: 0; }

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

	/* A route with a waypoint at each section. */
	.wiki-contents > ol > li { position: relative; padding-inline-start: 1.5rem; }

	.wiki-contents > ol > li::before {
		content: "";
		position: absolute;
		inset-block: 0;
		inset-inline-start: 0.3125rem;
		inline-size: 1px;
		background: var(--wiki-line);
	}

	.wiki-contents > ol > li:first-child::before { inset-block-start: 1rem; }
	.wiki-contents > ol > li:last-child:not(:has(ol))::before { inset-block-end: auto; block-size: 1rem; }
	.wiki-contents > ol > li:only-child::before { display: none; }

	.wiki-contents a {
		position: relative;
		display: block;
		padding-block: 0.4rem;
		color: var(--wiki-muted);
		text-decoration: none;
	}

	.wiki-contents > ol > li > a::before {
		content: "";
		position: absolute;
		inset-block-start: 0.75rem;
		inset-inline-start: -1.4375rem;
		inline-size: 0.5625rem;
		block-size: 0.5625rem;
		border: 1px solid var(--wiki-muted);
		background: var(--wiki-page);
		rotate: 45deg;
	}

	.wiki-contents li li a { padding-inline-start: 0.75rem; }
	.wiki-contents a:hover { color: var(--wiki-link); }
	.wiki-contents > ol { scroll-target-group: auto; }

	@supports selector(a:target-current) {
		.wiki-contents a:target-current { color: var(--wiki-link); font-weight: 600; }
		.wiki-contents > ol > li > a:target-current::before { border-color: var(--wiki-link); background: var(--wiki-link); }
	}

	.wiki-text, .wiki-infobox { min-inline-size: 0; }
	.wiki-text { max-inline-size: var(--wiki-measure); }

	.wiki-footer {
		margin-block-start: 3.5rem;
		padding-block-start: 1rem;
		border-block-start: 1px solid var(--wiki-line);
		color: var(--wiki-muted);
		font-size: 0.875rem;
	}

	@media (min-width: 48rem) {
		.wiki { padding-inline: 2rem; }

		.wiki-article:has(> .wiki-infobox) {
			grid-template-columns: minmax(0, var(--wiki-measure)) 17rem;
			column-gap: 2.5rem;
		}

		.wiki-article:has(> .wiki-infobox) > .wiki-header { grid-column: 1 / -1; }
		.wiki-article > .wiki-infobox { grid-area: 2 / 2; }
		.wiki-article > .wiki-text { grid-area: 2 / 1; }
	}

	@media (min-width: 75rem) {
		.wiki-article:has(> .wiki-contents) {
			grid-template-columns: 13rem minmax(0, var(--wiki-measure));
			column-gap: 3rem;
		}

		.wiki-article:has(> .wiki-contents):has(> .wiki-infobox) {
			grid-template-columns: 13rem minmax(0, var(--wiki-measure)) 18rem;
		}

		.wiki-article:has(> .wiki-contents) > .wiki-header { grid-column: 2 / -1; }
		.wiki-article:has(> .wiki-contents) > .wiki-text { grid-area: 2 / 2; }
		.wiki-article:has(> .wiki-contents) > .wiki-infobox { grid-area: 2 / 3; }

		.wiki-contents-button { display: none; }

		.wiki-contents[popover], .wiki-contents[popover]:popover-open {
			grid-area: 2 / 1;
			position: sticky;
			inset: 1.5rem auto auto;
			display: block;
			align-self: start;
			inline-size: auto;
			max-block-size: calc(100dvh - 3rem);
			margin: 0;
			padding: 0 0.5rem 0 0.25rem;
			overflow-y: auto;
			border: 0;
			background: none;
			box-shadow: none;
		}
	}

	.wiki-content > * { margin-block: 0 1.15rem; }
	.wiki-content > :last-child { margin-block-end: 0; }

	.wiki-content :is(h2, h3, h4) {
		scroll-margin-block-start: 1.5rem;
		font-family: var(--wiki-font-heading);
		line-height: 1.25;
		text-wrap: balance;
	}

	.wiki-content > h2 { margin-block: 3rem 0.9rem; font-size: 1.5rem; font-weight: 700; letter-spacing: -0.01em; }
	.wiki-content > h3 { margin-block: 2rem 0.6rem; font-size: 1.1875rem; font-weight: 700; }
	.wiki-content > h4 { margin-block: 1.5rem 0.4rem; font-size: 1rem; font-weight: 700; }
	.wiki-content > :first-child { margin-block-start: 0; }

	.wiki-content a:not([class]), .wiki-see a:not([class]), .wiki-missing a:not([class]) {
		color: var(--wiki-link);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}

	.wiki-content a:not([class]):hover, .wiki-see a:not([class]):hover, .wiki-missing a:not([class]):hover { text-decoration-thickness: 2px; }

	.wiki-content > :is(ul, ol) { padding-inline-start: 1.4rem; }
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

	.wiki-content > pre {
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

	.wiki-missing { padding-block: 1.25rem 0; }
	.wiki-missing > * { max-inline-size: var(--wiki-measure); }
	.wiki-missing p { margin-block: 1.15rem 0; }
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
		.wiki { padding: 0; min-block-size: 0; }
		.wiki::before, .wiki-bar, .wiki-language, .wiki-contents, .wiki-contents-button { display: none; }
	}
}`;
