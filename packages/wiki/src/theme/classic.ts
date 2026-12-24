/**
 * The look of the wikis players know: menus around a sheet, a colored title, the box of facts beside the
 * text and the rest of the group at the end. It is what a wiki uses until it chooses another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	END,
	FIND,
	GROUP,
	INFOBOX,
	MENU,
	NAME,
	NAV_BOXES,
	NOTICES,
	NOT_FOUND,
	PAGER,
	SIBLINGS,
	TEXT,
	TITLE,
	TOOLS,
	contentsFrom,
} from "./template-parts.js";
import { defineTheme } from "./theme.js";

/** The bar above every screen. */
const LAYOUT = `<div class="wiki wiki-classic">
	<header class="wiki-bar">
		${NAME}
		${FIND}
		${TOOLS}
		${MENU}
	</header>
	<main class="wiki-main"><wiki-screen /></main>
</div>
`;

/** The page a wiki opens with. */
const HOME = `<article class="wiki-article wiki-home">
	<div class="wiki-sheet">
		<header class="wiki-header">${TITLE}</header>
		<div class="wiki-body">
			${NOTICES}
			${INFOBOX}
			<div class="wiki-text">${TEXT}</div>
			${NAV_BOXES}
			${END}
		</div>
	</div>
</article>
`;

/** A page, with its sections beside the sheet where there is room. */
const ARTICLE = `<article class="wiki-article">
	${contentsFrom(2)}
	<div class="wiki-sheet">
		<header class="wiki-header">
			${TITLE}
			${GROUP}
		</header>
		<div class="wiki-body">
			${PAGER}
			${NOTICES}
			${INFOBOX}
			<div class="wiki-text">${TEXT}</div>
			${SIBLINGS}
			${NAV_BOXES}
			${END}
		</div>
	</div>
</article>
`;

/** Where each part goes. The chrome stays dark in both schemes, so the sheet stands out. */
const STYLESHEET = `@layer wiki {
	:root:has(.wiki-classic) { background: light-dark(#23262d, #0b0c0f); }

	.wiki-classic {
		--wiki-chrome: light-dark(#23262d, #0b0c0f);
		--wiki-on-chrome: #d3d7df;
		--wiki-page-width: 80rem;
		padding-inline: var(--wiki-gutter);
		background: var(--wiki-chrome);
	}

	.wiki-classic :is(.wiki-bar, .wiki-article, .wiki-missing, .wiki-listing) { max-inline-size: var(--wiki-page-width); margin-inline: auto; }

	.wiki-classic .wiki-bar {
		--wiki-focus: #fff;
		--ui-neutral-fg: var(--wiki-on-chrome);
		--ui-neutral-fg-emphasis: #fff;
		--ui-neutral-bg-tint: #ffffff1f;
		--ui-neutral-bg-tint-hover: #ffffff1f;
		--ui-neutral-bg-tint-pressed: #ffffff33;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0 1rem;
		padding-block: 0.375rem;
		color: var(--wiki-on-chrome);
		font-size: 0.9375rem;
	}

	.wiki-classic .wiki-name { color: #fff; }
	.wiki-classic .wiki-menu { grid-column: 1 / -1; min-inline-size: 0; }
	.wiki-classic .wiki-menu ul { display: flex; gap: 1.25rem; overflow-x: auto; white-space: nowrap; }
	.wiki-classic .wiki-menu [aria-current] { color: #fff; }
	.wiki-classic .wiki-tools { margin-inline: 0 -0.625rem; }

	.wiki-classic :is(.wiki-sheet, .wiki-missing, .wiki-listing) { margin-inline: calc(var(--wiki-gutter) * -1); background: var(--wiki-page); }

	.wiki-classic .wiki-header {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 1.5rem;
		padding: 1rem var(--wiki-gutter) 0.75rem;
		background: var(--wiki-fill);
		color: var(--wiki-on-fill);
		--wiki-focus: var(--wiki-on-fill);
	}

	.wiki-classic .wiki-listing { padding: 0; }
	.wiki-classic .wiki-listing .wiki-header { display: block; }
	.wiki-classic :is(.wiki-missing, .wiki-listing) { min-block-size: calc(100dvh - 6.25rem); }
	.wiki-classic .wiki-listing .wiki-body { padding-block: 1.5rem 3rem; }
	.wiki-classic .wiki-home .wiki-header { padding-block: 2.25rem 1.5rem; }
	.wiki-classic .wiki-home .wiki-title { font-size: clamp(2.25rem, 1.6rem + 2.6vw, 3.25rem); }
	.wiki-classic .wiki-group { font-size: 0.9375rem; }

	.wiki-classic .wiki-body { padding: 1rem var(--wiki-gutter) 2rem; }
	.wiki-classic .wiki-body::after { content: ""; display: block; clear: both; }

	.wiki-classic .wiki-pager { display: flex; justify-content: space-between; gap: 1rem; margin-block-end: 0.5rem; font-size: 0.9375rem; }
	.wiki-classic .wiki-pager a { display: inline-flex; align-items: center; gap: 0.375rem; min-block-size: 2.75rem; color: var(--wiki-link); }
	.wiki-classic .wiki-pager [rel="next"] { margin-inline-start: auto; }

	.wiki-classic .wiki-infobox { margin-block-end: 1.25rem; }
	.wiki-classic .wiki-infobox > [data-wiki-infobox] { --ui-neutral-border: var(--wiki-fill); --ui-radius-md: 0; }
	.wiki-classic .wiki-infobox > [data-wiki-infobox] > p:first-child { background: var(--wiki-fill); color: var(--wiki-on-fill); }

	.wiki-classic .wiki-content > :is(h2, h3, details) { display: flow-root; }
	.wiki-classic .wiki-content > h2 { padding-block-end: 0.25rem; border-block-end: 1px solid var(--wiki-line); }

	.wiki-classic .wiki-siblings { clear: both; margin-block-start: 2rem; border: 1px solid var(--wiki-line); font-size: 0.9375rem; }
	.wiki-classic .wiki-siblings-title { margin: 0; padding: 0.375rem 1rem; background: var(--wiki-fill); color: var(--wiki-on-fill); font-weight: 700; text-align: center; }
	.wiki-classic .wiki-siblings ul { display: flex; flex-wrap: wrap; gap: 0 1.25rem; padding: 0.25rem 1rem; }
	.wiki-classic .wiki-siblings li a { color: var(--wiki-link); }
	.wiki-classic .wiki-siblings li [aria-current] { color: var(--wiki-ink); }

	@media (min-width: 40rem) {
		.wiki-classic .wiki-infobox { float: inline-end; inline-size: 18.5rem; margin: 0 0 1.25rem 1.75rem; }
	}

	@media (min-width: 60rem) {
		.wiki-classic { --wiki-gutter: 1.75rem; }
		.wiki-classic .wiki-bar { grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 1.5rem; padding-block: 0.625rem 0.25rem; }
		.wiki-classic .wiki-bar .wiki-search { --wiki-focus: #fff; justify-self: end; inline-size: min(22rem, 100%); }
		.wiki-classic :is(.wiki-sheet, .wiki-missing, .wiki-listing) { margin-inline: 0; border-radius: 0.375rem 0.375rem 0 0; overflow: clip; }
		.wiki-classic :is(.wiki-sheet, .wiki-missing, .wiki-listing) { min-block-size: calc(100dvh - 7rem); }
		.wiki-classic :is(.wiki-missing, .wiki-listing) { margin-inline: auto; }
	}

	.wiki-classic .wiki-settings-width { display: none; }
	@media (min-width: 83rem) { .wiki-classic .wiki-settings-width { display: block; } }

	@media (min-width: 75rem) {
		.wiki-classic .wiki-article:has(> .wiki-contents) { display: grid; grid-template-columns: 11.5rem minmax(0, 1fr); column-gap: 1.75rem; }
		.wiki-classic .wiki-contents-button { display: none; }

		.wiki-classic .wiki-contents[popover], .wiki-classic .wiki-contents[popover]:popover-open {
			position: sticky;
			inset: 1rem auto auto;
			display: block;
			align-self: start;
			inline-size: auto;
			max-block-size: calc(100dvh - 2rem);
			margin: 0;
			padding: 0.5rem 0.25rem;
			overflow-y: auto;
			border: 0;
			background: none;
			box-shadow: none;
			color: #fff;
			--wiki-focus: #fff;
		}

		.wiki-classic .wiki-contents[popover] a { color: var(--wiki-on-chrome); }
		.wiki-classic .wiki-contents[popover] a:hover { color: #fff; }

		@supports selector(a:target-current) {
			.wiki-classic .wiki-contents[popover] a:target-current { color: #fff; }
		}
	}
}`;

/**
 * The classic look.
 *
 * @example new Wiki({ …, theme: classic({ accent: "#b45309" }) })
 */
export const classic = defineTheme({
	"layout.liquid": LAYOUT,
	"home.liquid": HOME,
	"article.liquid": ARTICLE,
	"not-found.liquid": NOT_FOUND,
	"theme.css": STYLESHEET,
});
