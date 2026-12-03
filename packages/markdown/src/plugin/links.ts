/**
 * A `Markdown.walk` visitor that rewrites the URLs a document points at: a link's
 * href, an image's src, and the href and src of an allowlisted element, and marks
 * links that leave the site. A file written to be read in one place renders its
 * relative links correctly in another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

/** The element attributes holding a URL the visitor rewrites. */
const URL_ATTRIBUTES = ["href", "src"] as const;

/** A scheme at the start of a URL, which is what makes it absolute. */
const SCHEME = /^[a-z][a-z\d+.-]*:/i;

/** The nodes whose URLs the visitor rewrites, handed to the rewrite hook beside the URL. */
export type LinkedNode = Markdown.Link | Markdown.Image | Markdown.Element;

/** Where relative URLs resolve, and the caller's own mapping run after that. */
export interface LinksOptions {
	/**
	 * The absolute URL a relative one resolves against, the way a browser resolves it
	 * against a page. Absolute URLs, `mailto:`/`tel:` and fragment-only `#id` links,
	 * which point inside the page, keep what the author wrote.
	 */
	base?: string | URL;
	/**
	 * Runs on every URL once `base` has resolved it, absolute ones included, so it can
	 * map a `.md` file to a route or a registry page to a local one.
	 * @returns The URL to write, or `undefined` to keep the one it was given
	 */
	rewrite?: (url: string, node: LinkedNode) => string | undefined;
	/**
	 * Attributes for links that leave the site: an `http:` or `https:` URL on a host
	 * other than `base`'s, or any such URL when there is no base. `true` writes
	 * `rel="noopener noreferrer"` alone.
	 */
	external?: true | ExternalLinkOptions;
}

/** What a link that leaves the site carries. */
export interface ExternalLinkOptions {
	/**
	 * Joined with any `rel` the link already has.
	 * @default ["noopener", "noreferrer"]
	 */
	rel?: readonly string[];
	/** Where the link opens, such as `_blank`; links keep the browser's default when unset. */
	target?: string;
	/** Decides which links count as external, replacing the host comparison. */
	isExternal?: (url: URL) => boolean;
}

/** The `rel` values an external link gets unless the caller names its own. */
const DEFAULT_REL = ["noopener", "noreferrer"];

/**
 * Builds the visitor. A node whose URLs come out as written is handed back as the
 * same object, so a walk over a document with nothing to rewrite shares it whole.
 *
 * @param options - The base to resolve against and the rewrite hook
 * @returns A visitor to pass to `Markdown.walk`, alone or spread beside others
 * @throws {TypeError} Inside the walk, at the node, when `base` is no absolute URL
 * @example Markdown.walk(document, links({ base: "https://github.com/acme/repo/blob/main/" }))
 * @example Markdown.walk(document, links({ base: "https://example.com/", external: { target: "_blank" } }))
 */
export function links(options: LinksOptions = {}) {
	let { base, rewrite } = options;
	let external = options.external === true ? {} : options.external;

	/** Whether a written href leaves the site, by the caller's rule or by its host. */
	function leavesSite(href: string, settings: ExternalLinkOptions): boolean {
		if (!URL.canParse(href)) return false;
		let url = new URL(href);
		if (settings.isExternal) return settings.isExternal(url);
		if (url.protocol !== "http:" && url.protocol !== "https:") return false;
		return url.host !== hostOf(base);
	}

	/** The link with the external attributes added, or `undefined` when it stays on the site. */
	function markExternal(node: Markdown.Link, href: string): Markdown.Link | undefined {
		if (!external || !leavesSite(href, external)) return undefined;

		let attributes: Markdown.Attributes = { ...node.attributes };
		let existing = typeof attributes.rel === "string" ? attributes.rel.split(/\s+/) : [];
		let rel = new Set([...existing, ...(external.rel ?? DEFAULT_REL)].filter(Boolean));
		attributes.rel = [...rel].join(" ");
		if (external.target !== undefined) attributes.target = external.target;

		return { ...node, href, attributes };
	}

	/** The URL resolved against the base and passed through the hook. */
	function rewriteURL(url: string, node: LinkedNode): string {
		let resolved = base !== undefined && isRelative(url) ? new URL(url, base).href : url;
		return rewrite?.(resolved, node) ?? resolved;
	}

	return {
		link(node) {
			let href = rewriteURL(node.href, node);
			let marked = markExternal(node, href);
			if (marked) return marked;
			if (href === node.href) return undefined;
			return { ...node, href };
		},
		image(node) {
			let src = rewriteURL(node.src, node);
			if (src === node.src) return undefined;
			return { ...node, src };
		},
		/** Only string values are URLs here; one holding a variable waits for its value. */
		element(node) {
			let attributes: Markdown.Attributes | undefined;
			for (let name of URL_ATTRIBUTES) {
				let value = node.attributes[name];
				if (typeof value !== "string") continue;
				let url = rewriteURL(value, node);
				if (url === value) continue;
				attributes ??= { ...node.attributes };
				attributes[name] = url;
			}
			if (!attributes) return undefined;
			return { ...node, attributes };
		},
	} satisfies Markdown.Visitor;
}

/**
 * A URL with no scheme that is more than a fragment. An empty one stays empty,
 * since resolving it would point at the base itself.
 */
function isRelative(url: string): boolean {
	return url !== "" && !url.startsWith("#") && !SCHEME.test(url);
}

/**
 * @param base - The base the options name, if any
 * @returns Its host, or nothing when there is no base or it is no absolute URL
 */
function hostOf(base: string | URL | undefined): string | undefined {
	if (base === undefined || !URL.canParse(base)) return undefined;
	return new URL(base).host;
}
