/**
 * The look of a game's own encyclopedia: every creature or item of a group listed with its picture, the one
 * being read shown large with its facts, and its text beside it. It suits pages read one after another.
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
	SIBLINGS,
	TEXT,
	TITLE,
	TOOLS,
	contentsFrom,
} from "./template-parts.js";
import { defineTheme } from "./theme.js";

/** The column that stays while the reader goes through a group. */
const LAYOUT = `<div class="wiki wiki-bestiary">
	<header class="wiki-bar">
		${NAME}
		${FIND}
		${SIBLINGS}
		${MENU}
		${TOOLS}
	</header>
	<main class="wiki-main"><wiki-screen /></main>
</div>
`;

/** The page a wiki opens with. */
const HOME = `<article class="wiki-article wiki-home">
	<header class="wiki-header">${TITLE}</header>
	<div class="wiki-text">
		${NOTICES}
		${TEXT}
		${NAV_BOXES}
		${END}
	</div>
	${INFOBOX}
</article>
`;

/** A page: its name, its facts and its text, in the order a phone shows them. */
const ARTICLE = `<article class="wiki-article">
	<header class="wiki-header">
		${GROUP}
		${TITLE}
	</header>
	${INFOBOX}
	<div class="wiki-text">
		${NOTICES}
		${TEXT}
		${NAV_BOXES}
		${END}
	</div>
	${contentsFrom(4)}
</article>
`;

/** Where each part goes. */
const STYLESHEET = `@layer wiki {
	:root:has(.wiki-bestiary) {
		--wiki-page: light-dark(#f4f5f7, #14171c);
		--wiki-panel: light-dark(#e7eaef, #22272f);
		--wiki-column: light-dark(#dfe3e9, #0e1014);
		--wiki-stage: light-dark(#fbfcfd, #1b1f26);
	}

	.wiki-bestiary .wiki-bar { display: grid; grid-template-columns: minmax(0, 1fr); padding: 0.5rem var(--wiki-gutter); background: var(--wiki-column); font-size: 0.9375rem; }
	.wiki-bestiary .wiki-siblings-title { margin: 0; color: var(--wiki-muted); font-size: 0.875rem; }
	.wiki-bestiary .wiki-siblings [aria-current] { background: color-mix(in oklab, var(--wiki-accent), var(--wiki-column) 72%); }
	.wiki-bestiary .wiki-siblings li a { padding-inline: 0.625rem; border-radius: var(--wiki-radius); }

	.wiki-bestiary :is(.wiki-text, .wiki-missing) { padding: 1.5rem var(--wiki-gutter) 5rem; }
	.wiki-bestiary .wiki-listing { max-inline-size: none; margin-inline: 0; padding: 1.25rem var(--wiki-gutter) 5rem; }
	.wiki-bestiary .wiki-listing .wiki-header { margin-block-end: 1.5rem; }
	.wiki-bestiary .wiki-listing .wiki-body { max-inline-size: 68rem; }
	:root[data-wiki-width="wide"] .wiki-bestiary .wiki-listing .wiki-body { max-inline-size: var(--wiki-page-width); }
	.wiki-bestiary .wiki-entry-icon { background: color-mix(in oklab, var(--wiki-accent), var(--wiki-stage) 72%); }
	.wiki-bestiary .wiki-text > .wiki-nav-boxes { max-inline-size: 68rem; }
	.wiki-bestiary .wiki-text > * { max-inline-size: var(--wiki-measure); }
	.wiki-bestiary .wiki-home .wiki-text > * { max-inline-size: 68rem; }
	.wiki-bestiary .wiki-home .wiki-content > p { max-inline-size: var(--wiki-measure); }
	.wiki-bestiary .wiki-article > .wiki-header { padding: 1.25rem var(--wiki-gutter) 0.75rem; }
	.wiki-bestiary .wiki-missing .wiki-header { margin-block-end: 1rem; }
	.wiki-bestiary .wiki-article > .wiki-header + .wiki-text { padding-block-start: 0.25rem; }
	.wiki-bestiary .wiki-group { color: var(--wiki-muted); font-size: 0.9375rem; }
	.wiki-bestiary .wiki-title { font-size: clamp(2.25rem, 1.6rem + 2vw, 2.875rem); letter-spacing: -0.02em; }

	.wiki-bestiary .wiki-infobox { padding: var(--wiki-gutter); background: var(--wiki-stage); }
	.wiki-bestiary .wiki-infobox > [data-wiki-infobox] { --ui-neutral-bg-tint: transparent; --ui-neutral-border: transparent; --ui-radius-md: 0; }
	.wiki-bestiary .wiki-infobox > [data-wiki-infobox] > p:first-child { display: none; }
	.wiki-bestiary .wiki-infobox dl > div { border-block-end: 1px solid var(--wiki-line); }
	.wiki-bestiary .wiki-infobox dd { text-align: end; }
	.wiki-bestiary .wiki-infobox figure { background: color-mix(in oklab, var(--wiki-accent), var(--wiki-stage) 70%); }
	.wiki-bestiary .wiki-infobox img { max-block-size: 17rem; padding: 0.75rem; }

	.wiki-bestiary .wiki-content a[data-wiki-card] { background: color-mix(in oklab, var(--wiki-card, var(--wiki-accent)), var(--wiki-stage) 68%); color: var(--wiki-ink); }

	@media (max-width: 59.99rem) {
		.wiki-bestiary .wiki-bar { grid-template-columns: minmax(0, 1fr) auto; column-gap: 0.5rem; }
		.wiki-bestiary .wiki-tools { grid-area: 1 / 2; justify-content: end; margin-inline: 0 -0.625rem; }
		.wiki-bestiary .wiki-bar > nav { grid-column: 1 / -1; min-inline-size: 0; }
		.wiki-bestiary .wiki-bar > nav ul { display: flex; gap: 0 1.25rem; overflow-x: auto; white-space: nowrap; }
		.wiki-bestiary .wiki-bar > .wiki-siblings ul { gap: 0 0.25rem; }
		.wiki-bestiary .wiki-siblings-title { display: none; }
	}

	.wiki-bestiary .wiki-settings-width { display: none; }
	@media (min-width: 72rem) {
		.wiki-bestiary .wiki-settings-width { display: block; }
		:root[data-wiki-width="wide"] .wiki-bestiary .wiki-article:has(> .wiki-infobox) { grid-template-columns: 21rem minmax(0, 1fr); }
	}

	@media (min-width: 60rem) {
		.wiki-bestiary { --wiki-gutter: 1.75rem; display: grid; grid-template-columns: 15.5rem minmax(0, 1fr); }
		.wiki-bestiary .wiki-bar { position: sticky; inset-block-start: 0; display: flex; flex-direction: column; block-size: 100dvh; padding: 1rem 0.875rem 0; overflow-y: auto; }
		.wiki-bestiary .wiki-bar > * { flex: none; }
		.wiki-bestiary .wiki-tools { margin-inline: 0; position: sticky; inset-block-end: 0; margin-block-start: auto; padding-block: 0.375rem; border-block-start: 1px solid var(--wiki-line); background: var(--wiki-column); }
		.wiki-bestiary .wiki-tools > button > span { inset: auto auto calc(100% + 0.25rem) 0; }
		.wiki-bestiary :is(.wiki-name, .wiki-siblings-title, .wiki-menu a) { padding-inline: 0.625rem; }
		.wiki-bestiary .wiki-name:has(.wiki-logo) { margin-block-end: 0.75rem; }
		.wiki-bestiary .wiki-bar .wiki-search { margin: 0.5rem 0.625rem 0.25rem; }
		.wiki-bestiary .wiki-siblings { margin-block-start: 0.75rem; }
		.wiki-bestiary .wiki-siblings li a { min-block-size: 2.5rem; }
		.wiki-bestiary .wiki-menu { margin-block-start: 1rem; padding-block-start: 0.75rem; border-block-start: 1px solid var(--wiki-line); }
		.wiki-bestiary .wiki-menu a { min-block-size: 2.25rem; }
		.wiki-bestiary .wiki-menu li:not(.wiki-browse) + .wiki-browse { margin-block-start: 0.75rem; }
		.wiki-bestiary .wiki-main { display: grid; }
		.wiki-bestiary .wiki-article:has(> .wiki-infobox) { display: grid; grid-template: auto 1fr / minmax(19rem, 2fr) minmax(0, 3fr); }
		.wiki-bestiary .wiki-article > .wiki-infobox { grid-area: 1 / 1 / 3; }
		.wiki-bestiary .wiki-article:has(> .wiki-infobox) > :is(.wiki-header, .wiki-text) { grid-column: 2; }
		.wiki-bestiary .wiki-article > .wiki-header { padding: 2rem 2.5rem 1rem; }
		.wiki-bestiary :is(.wiki-missing, .wiki-listing) { padding: 2rem 2.5rem 5rem; }
		.wiki-bestiary .wiki-article > .wiki-text { padding: 0 2.5rem 5rem; }
	}
}`;

/**
 * The bestiary look.
 *
 * @example new Wiki({ …, theme: bestiary({ pixelated: true }) })
 */
export const bestiary = defineTheme({
	"layout.liquid": LAYOUT,
	"home.liquid": HOME,
	"article.liquid": ARTICLE,
	"not-found.liquid": NOT_FOUND,
	"theme.css": STYLESHEET,
});
