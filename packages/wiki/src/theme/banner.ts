/**
 * A look that opens every page as a poster: its color, its name and its picture as large as the screen
 * allows, then its key facts in a strip. It suits subjects with artwork of their own.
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

/** The bar, on the color the screen goes on with. */
const LAYOUT = `<div class="wiki wiki-banner">
	<header class="wiki-bar">
		${NAME}
		${FIND}
		${TOOLS}
		${MENU}
	</header>
	<main class="wiki-main"><wiki-screen /></main>
</div>
`;

/** The main picture, which repeats what the infobox describes. */
const PICTURE = `{% if page.image %}<img class="wiki-picture" src="{{ page.image.src }}" alt="">{% endif %}`;

/** What follows the text, as wide as the text and the column beside it. */
const AFTER = `<div class="wiki-after">
			${NAV_BOXES}
			${END}
		</div>`;

/** The page a wiki opens with. */
const HOME = `<article class="wiki-article wiki-home">
	<header class="wiki-header">
		<div>${TITLE}</div>
		${PICTURE}
	</header>
	<div class="wiki-body">
		<div class="wiki-text">
			${NOTICES}
			${TEXT}
		</div>
		${INFOBOX}
		${AFTER}
	</div>
</article>
`;

/** A page, with everything beside the text in one column. */
const ARTICLE = `<article class="wiki-article">
	<header class="wiki-header">
		<div>
			${TITLE}
			${GROUP}
		</div>
		${PICTURE}
	</header>
	{% if page.facts.size > 0 %}
		<dl class="wiki-facts" lang="{{ page.language }}">
			{% for fact in page.facts %}
				<div><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
			{% endfor %}
		</dl>
	{% endif %}
	${contentsFrom(4)}
	<div class="wiki-body">
		<div class="wiki-text">
			${NOTICES}
			${TEXT}
		</div>
		{% if page.infobox or siblings %}
			<div class="wiki-aside">
				${INFOBOX}
				${SIBLINGS}
			</div>
		{% endif %}
		${AFTER}
	</div>
</article>
`;

/** Where each part goes. */
const STYLESHEET = `@layer wiki {
	.wiki-banner { --wiki-radius: 0; }

	.wiki-banner :is(.wiki-bar, .wiki-header, .wiki-facts, .wiki-body) { padding-inline: max(var(--wiki-gutter), (100% - var(--wiki-page-width)) / 2); }

	.wiki-banner :is(.wiki-bar, .wiki-header) {
		--wiki-focus: var(--wiki-on-fill);
		background: var(--wiki-fill);
		color: var(--wiki-on-fill);
	}

	.wiki-banner .wiki-bar {
		--ui-neutral-fg: var(--wiki-on-fill);
		--ui-neutral-fg-emphasis: var(--wiki-on-fill);
		--ui-neutral-bg-tint: #00000014;
		--ui-neutral-bg-tint-hover: #00000014;
		--ui-neutral-bg-tint-pressed: #00000024;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0 1rem;
		padding-block: 0.625rem;
		font-size: 0.9375rem;
		font-weight: 600;
	}

	.wiki-banner .wiki-menu { grid-column: 1 / -1; min-inline-size: 0; }
	.wiki-banner .wiki-menu ul { display: flex; gap: 1.5rem; overflow-x: auto; white-space: nowrap; }
	.wiki-banner .wiki-tools { margin-inline: 0 -0.625rem; }

	.wiki-banner .wiki-header { display: grid; align-items: end; gap: 1rem; padding-block-start: 1.25rem; }
	.wiki-banner .wiki-header > div { align-self: center; padding-block-end: 1.25rem; }
	.wiki-banner .wiki-title { font-size: clamp(3rem, 1.5rem + 7vw, 6.5rem); font-weight: 800; letter-spacing: -0.04em; line-height: 0.98; }
	.wiki-banner :is(.wiki-missing, .wiki-listing) .wiki-header { padding-block-end: 1.75rem; }
	.wiki-banner .wiki-listing { max-inline-size: none; padding: 0; }
	.wiki-banner .wiki-listing .wiki-header { display: block; }
	.wiki-banner .wiki-listing .wiki-group { margin: 0; font-size: 1.0625rem; }
	.wiki-banner .wiki-listing .wiki-title { font-size: clamp(2.25rem, 1.5rem + 3vw, 4rem); line-height: 1.02; }
	.wiki-banner .wiki-listing .wiki-body { display: block; padding-block-start: 2.5rem; }
	.wiki-banner .wiki-list-title { font-size: 1.75rem; letter-spacing: -0.02em; }
	.wiki-banner .wiki-entry-icon { background: var(--wiki-fill); color: var(--wiki-on-fill); }
	.wiki-banner .wiki-entry-icon:empty::before { background: currentColor; }
	.wiki-banner .wiki-missing .wiki-title { font-size: clamp(2.5rem, 1.5rem + 4vw, 4.5rem); }
	.wiki-banner .wiki-group { margin-block-start: 0.75rem; font-size: 1.25rem; font-weight: 500; }
	.wiki-banner .wiki-picture { display: block; inline-size: var(--wiki-image-size); block-size: 13rem; max-inline-size: 100%; object-fit: contain; object-position: bottom; image-rendering: var(--wiki-image-rendering); }

	.wiki-banner .wiki-facts { display: flex; flex-wrap: wrap; gap: 0.75rem 2.75rem; margin: 0; padding-block: 1rem; background: light-dark(#17181c, #000); color: #fff; }
	.wiki-banner .wiki-facts div { display: flex; flex-direction: column-reverse; }
	.wiki-banner .wiki-facts dt { color: #c9cbd2; font-size: 0.875rem; line-height: 1.35; }
	.wiki-banner .wiki-facts dd { margin: 0; font-size: 1.5rem; font-weight: 700; line-height: 1.2; }

	.wiki-banner .wiki-body { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: 2.5rem 4.5rem; padding-block: 2rem 5rem; }
	.wiki-banner .wiki-text { max-inline-size: var(--wiki-measure); font-size: 1.0625rem; }
	.wiki-banner .wiki-home .wiki-text { max-inline-size: none; }
	.wiki-banner .wiki-home .wiki-content > p { max-inline-size: var(--wiki-measure); }
	.wiki-banner .wiki-content > h2 { font-size: 1.75rem; letter-spacing: -0.02em; }

	.wiki-banner .wiki-after { grid-column: 1 / -1; min-inline-size: 0; }
	.wiki-banner .wiki-after > :first-child { margin-block-start: 0; }
	.wiki-banner .wiki-aside { display: grid; gap: 2rem; min-inline-size: 0; }
	.wiki-banner .wiki-siblings-title { margin: 0 0 0.5rem; font-weight: 700; }
	.wiki-banner .wiki-siblings ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: 0.5rem 1rem; }
	.wiki-banner .wiki-siblings img { inline-size: 3rem; block-size: 3rem; padding: 0.3125rem; background: var(--wiki-fill); }
	.wiki-banner [data-wiki-card] img { block-size: 8rem; }

	@media (min-width: 48rem) {
		.wiki-banner .wiki-header { grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); }
		.wiki-banner .wiki-picture { justify-self: center; block-size: 18rem; }
	}

	.wiki-banner .wiki-settings-width { display: none; }
	@media (min-width: 76rem) { .wiki-banner .wiki-settings-width { display: block; } }

	@media (min-width: 60rem) {
		.wiki-banner { --wiki-gutter: 3rem; }
		.wiki-banner .wiki-bar { grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 1.75rem; }
		.wiki-banner .wiki-bar .wiki-search { --wiki-focus: var(--wiki-on-fill); justify-self: end; inline-size: min(22rem, 100%); }
		.wiki-banner .wiki-body:has(> :is(.wiki-aside, .wiki-infobox)) { grid-template-columns: minmax(0, 1fr) 20rem; }
		.wiki-banner .wiki-siblings ul { grid-template-columns: minmax(0, 1fr); }
	}
}`;

/**
 * The banner look.
 *
 * @example new Wiki({ …, theme: banner({ pixelated: true }) })
 */
export const banner = defineTheme({
	"layout.liquid": LAYOUT,
	"home.liquid": HOME,
	"article.liquid": ARTICLE,
	"not-found.liquid": NOT_FOUND,
	"theme.css": STYLESHEET,
});
