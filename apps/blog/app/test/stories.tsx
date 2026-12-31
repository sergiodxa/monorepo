/**
 * What the blog's stories share: one moment, a stand-in for the build's assets, a picture that
 * needs no network, and the renderer that gives a page view its model the way `ctx.render` does.
 * The stories server adds the real stylesheets and script to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { RemixNode } from "remix/component";

/** The moment every story happens at, so its dates read the same each day. */
export const STORY_NOW = new Date("2026-12-10T15:30:00Z");

/** Where the stories server serves any file from its absolute path. */
const SERVED_FILES = "/assets/files";

/**
 * The stylesheets after the theme, in the order `resources/layouts/document.tsx` imports them.
 * They are linked one by one because the stories server's bundler, which builds the ones
 * `.config/stories.tsx` imports, rejects their `::highlight()` rules and `/fonts/` addresses.
 */
const LINKED_STYLESHEETS = [
	import.meta.resolve("@sdxc/highlight/styles.css"),
	...[
		"highlight",
		"encore",
		"wakaba",
		"malfoid",
		"malfoid-puzzle",
		"stories",
		"stories-downloads",
		"story-comments",
	].map((name) => new URL(`../../resources/css/${name}.css`, import.meta.url).href),
];

/** What a page's document links, in place of what a build would have written. */
export const STORY_ASSETS: DocumentAssets = {
	stylesheets: LINKED_STYLESHEETS.map((url) => SERVED_FILES + new URL(url).pathname),
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** A square picture that loads from the page itself. */
export const STORY_PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="#7a8aa8" d="M0 0h1v1H0z"/></svg>',
)}`;

/**
 * Renders a page view with its model, so a story shows the whole document a controller answers
 * with. The model is checked against the view's own type.
 *
 * @param View The view a controller passes to `ctx.render`.
 * @param model The data that controller would load.
 * @example renderPage(FeedView, { items: [] })
 */
export function renderPage<Model>(
	View: () => (props: { model: Model; assets: DocumentAssets }) => RemixNode,
	model: NoInfer<Model>,
): RemixNode {
	return View()({ model, assets: STORY_ASSETS });
}
