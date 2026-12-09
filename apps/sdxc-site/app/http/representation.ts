/**
 * How a `/pkg` page picks between its two representations at one address: the page a browser
 * renders, or its Markdown for a client that sends `Accept: text/markdown`. Either answer says
 * `Vary: Accept`, and each carries its own validator, so no cache hands one for the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vary } from "@sdxc/http/cache";
import { accepts } from "@sdxc/http/negotiate";
import { markdown, text } from "@sdxc/http/response";

import { withBundleCache } from "~/app/http/caching";

/** The variant a Markdown answer's validator is computed with, apart from the page's own. */
const MARKDOWN_VARIANT = "markdown";

/**
 * Whether a request asks for Markdown over HTML. A browser's `*` / `*` and an absent header
 * both prefer the page.
 */
export function prefersMarkdown(request: Request): boolean {
	return accepts(request).preferred("text/html", "text/markdown") === "text/markdown";
}

/**
 * A Markdown answer with the bundle's cache policy, or a plain `404` when the address names
 * nothing; `negotiated` marks an answer chosen by `Accept`, which then says so in `Vary`.
 *
 * @param request - The request being answered, carrying the reader's validators.
 * @param source - The page as Markdown, or `null` when nothing answers to the address.
 * @param negotiated - Whether the address also answers with HTML.
 */
export async function markdownAnswer(
	request: Request,
	source: string | null,
	negotiated = false,
): Promise<Response> {
	let response =
		source === null
			? text("Not found\n", { status: 404 })
			: await withBundleCache(request, () => markdown(source), MARKDOWN_VARIANT);
	return negotiated ? varyOnAccept(response) : response;
}

/**
 * The response with `Accept` added to its `Vary`, copied first so a response whose headers
 * are immutable, such as a redirect, takes it too.
 */
export function varyOnAccept(response: Response): Response {
	let copy = new Response(response.body, response);
	vary(copy.headers, "Accept");
	return copy;
}

/**
 * Answers a negotiated page: its Markdown when the request prefers it, else its HTML, either
 * one varying on `Accept`.
 *
 * @param request - The request being answered.
 * @param page - The two representations, each rendered only when chosen.
 */
export async function negotiate(
	request: Request,
	page: { html: () => Promise<Response>; markdown: () => Promise<string | null> },
): Promise<Response> {
	if (prefersMarkdown(request)) return await markdownAnswer(request, await page.markdown(), true);
	return varyOnAccept(await page.html());
}

/**
 * Answers a page in the representation its address names: `.md` serves the Markdown alone, a
 * bare address negotiates on `Accept`, and any other extension names nothing.
 *
 * @param request - The request being answered.
 * @param format - The extension the route captured, if any.
 * @param page - The two representations, each rendered only when chosen.
 */
export async function represent(
	request: Request,
	format: string | undefined,
	page: { html: () => Promise<Response>; markdown: () => Promise<string | null> },
): Promise<Response> {
	if (format === undefined) return await negotiate(request, page);
	return await markdownAnswer(request, format === "md" ? await page.markdown() : null);
}

/**
 * A `404` in the representation the address names: the site's not-found page for a bare
 * address, and a plain-text one for an address with an extension.
 */
export async function representNotFound(
	request: Request,
	format: string | undefined,
	html: () => Promise<Response>,
): Promise<Response> {
	if (format === undefined) return await html();
	return await markdownAnswer(request, null);
}

/**
 * Splits a wildcard slug from the extension its route captured. Only `md` is a format; any
 * other extension belongs to the slug, so `v1.2-notes` stays one slug.
 */
export function slugFormat(params: { slug: string; format?: string }): {
	slug: string;
	format: "md" | undefined;
} {
	if (params.format === undefined || params.format === "md") {
		return { slug: params.slug, format: params.format };
	}
	return { slug: `${params.slug}.${params.format}`, format: undefined };
}
