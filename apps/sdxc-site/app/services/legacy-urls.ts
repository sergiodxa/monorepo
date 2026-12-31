/**
 * Where every address the site used to answer on lives now: the package reference under `/api`
 * and `/docs/packages`, and the guides that moved into a package's site. The redirects and the
 * README link rewriting both read it, so an old link reaches its page in one hop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { pkgHref } from "~/app/services/package-sites";
import { THEMING_SLUG } from "~/app/services/theming";
import { isUiSubpath } from "~/app/services/ui-subpaths";
import { findFoundations } from "~/resources/content/foundations";

/** The old prefixes of the package reference, newest first. */
const API_PREFIXES = ["/api", "/docs/packages"];

/** The old `/docs` prefix every guide answered under. */
const DOCS_PREFIX = "/docs/";

/** The suffix a Markdown twin carries, which the new address keeps. */
const MARKDOWN_SUFFIX = ".md";

/**
 * `@sdxc/ui` pages renamed when the landing kit took its name, by their old slug under
 * `/api/ui`, so a link from before the rename still lands in one hop.
 */
const RENAMED_UI_SLUGS: Readonly<Record<string, string>> = {
	"marketing-foundations": "landing-foundations",
	"marketing-section": "landing-section",
	"marketing-header": "landing-header",
};

/**
 * The address a former path answers on now, with its query string, or `null` for a path that
 * never moved.
 *
 * @param pathname - The path asked for, a `.md` twin included.
 * @param search - The query string, `?` included, which the new address keeps.
 */
export function legacyTarget(pathname: string, search: string): string | null {
	let markdown = pathname.endsWith(MARKDOWN_SUFFIX);
	let path = markdown ? pathname.slice(0, -MARKDOWN_SUFFIX.length) : pathname;
	let params = new URLSearchParams(search);

	let target = legacyPath(path, params);
	if (target === null) return null;

	let query = params.toString();
	return `${target}${markdown ? MARKDOWN_SUFFIX : ""}${query ? `?${query}` : ""}`;
}

/**
 * The new path for a former one without its `.md` suffix. `params` is the query string the
 * redirect keeps, which an icon's address adds its name to.
 */
function legacyPath(path: string, params: URLSearchParams): string | null {
	for (let prefix of API_PREFIXES) {
		if (path === prefix) return pkgHref.index();
		if (path.startsWith(`${prefix}/`)) return apiPath(path.slice(prefix.length + 1), params);
	}

	if (path.startsWith(DOCS_PREFIX)) {
		let moved = movedGuide(path.slice(DOCS_PREFIX.length));
		if (moved !== null) return pkgHref.item(moved.site, "guides", moved.slug);
	}

	return null;
}

/**
 * Guides that moved off their `/docs` slug, by that slug. A folder entry (ending in `/`) moves
 * every guide under it, keeping the rest of the slug after the new prefix.
 */
const MOVED_GUIDES: ReadonlyArray<{ from: string; site: string; to: string }> = [
	{ from: "building-remix-apps/visual-novels", site: "novel", to: "first-novel" },
	{ from: "desktop-apps/", site: "desktop", to: "" },
	{ from: "macos-apis/", site: "desktop", to: "macos/" },
	{ from: "sdxc/", site: "kit", to: "" },
	{ from: "visual-novels/", site: "novel", to: "" },
	{ from: "content-and-feeds/markdown-pipeline", site: "markdown", to: "pipeline" },
	{ from: "content-and-feeds/markdown-plugins", site: "markdown", to: "plugins" },
	{ from: "content-and-feeds/markdown-variables", site: "markdown", to: "variables" },
	{ from: "content-and-feeds/markdown-frames", site: "markdown", to: "frames" },
	{
		from: "content-and-feeds/markdown-cross-references",
		site: "markdown",
		to: "cross-references",
	},
	{ from: "content-and-feeds/youtube-embeds", site: "markdown", to: "youtube-embeds" },
	{ from: "content-and-feeds/pixel-art", site: "pixel-art", to: "drawing" },
	{ from: "content-and-feeds/game-sprites", site: "pixel-art", to: "game-sprites" },
	{ from: "content-and-feeds/pixel-art-format", site: "pixel-art", to: "json-format" },
];

/**
 * Where a guide that moved off a `/docs` slug lives now, or `null` for a slug that never
 * moved; a bookmark, a search result or a link from another site follows it in one redirect.
 */
export function movedGuide(slug: string): { site: string; slug: string } | null {
	for (let move of MOVED_GUIDES) {
		if (move.from.endsWith("/")) {
			if (slug.startsWith(move.from)) {
				return { site: move.site, slug: `${move.to}${slug.slice(move.from.length)}` };
			}
		} else if (slug === move.from) {
			return { site: move.site, slug: move.to };
		}
	}
	return null;
}

/** The new path of a page that answered under `/api/<rest>`. */
function apiPath(rest: string, params: URLSearchParams): string {
	let [name = "", first, second] = rest.split("/");

	if (name === "icons") {
		if (first) params.set("q", first);
		return pkgHref.list("icons", "gallery");
	}
	if (first === undefined) return pkgHref.site(name);

	if (name === "u" && second === undefined) return pkgHref.item("u", "utilities", first);
	if (name === "ui" && second === undefined) {
		let slug = RENAMED_UI_SLUGS[first] ?? first;
		let guide = slug === THEMING_SLUG || findFoundations(slug) !== null;
		return pkgHref.item("ui", guide ? "guides" : "components", slug);
	}
	if (name === "ui" && second !== undefined && isUiSubpath(first)) {
		return pkgHref.item("ui", first, second);
	}

	return `${pkgHref.site(name)}/${rest.slice(name.length + 1)}`;
}
