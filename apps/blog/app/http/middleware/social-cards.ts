/**
 * Serves any page's social card at the page's own address with `.png` added
 * (`/articles/the-remix-way.png`, `/index.png` for the home page). It runs before routing,
 * since the post and topic patterns take an extension and would claim the `.png` path.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CacheTag } from "@sdxc/workers-cache";
import type { Middleware } from "remix/router";

import { currentLog } from "@sdxc/logger";
import { cacheTag } from "@sdxc/workers-cache";

import type { SocialCard } from "~/app/services/social-card";

import { currentEnv } from "~/app/http/middleware/env";
import { TAGS } from "~/app/initializers/cache";
import { socialCards as cardStorage } from "~/app/models/social-cards";
import {
	pagePathFromCardPath,
	readSocialCard,
	socialCardKey,
	socialCardVersion,
} from "~/app/services/social-card";
import { PROFILE } from "~/config/profile";

/**
 * A post's card at the edge until the post is edited, which purges its tag: nothing else
 * changes what the card shows. A browser keeps it an hour.
 */
const POST_CACHE_CONTROL = "public, max-age=3600, s-maxage=2592000";

/**
 * A listing's card for an hour. Every CMS write purges it at once, and the hour bounds how
 * long a scheduled post that goes live without a write waits to appear; storage is keyed by
 * content, so an expiry with nothing new costs a page render and no drawing.
 */
const LISTING_CACHE_CONTROL = "public, max-age=3600, s-maxage=3600";

/**
 * A standalone page's card for a day. Only a deploy changes the copy those cards draw, and
 * each deploy starts on an empty edge cache.
 */
const PAGE_CACHE_CONTROL = "public, max-age=3600, s-maxage=31536000";

/**
 * Answers a `GET` for `<page>.png` with that page's card: the stored one, or one rendered,
 * stored after the response, and returned. The query reaches the page, so a chapter link's
 * quote reaches its card. A `.png` path naming no published page continues to the router. The drawing code and fonts load on the first card drawn.
 *
 * @param fetchPage Answers a request through the router installing this middleware.
 */
export default function socialCards(
	fetchPage: (request: Request) => Promise<Response>,
): Middleware {
	return async (context, next) => {
		let { pathname } = context.url;
		if (context.request.method !== "GET" || !pathname.endsWith(".png")) return next();
		let pagePath = pagePathFromCardPath(pathname.slice(1, -".png".length));
		let search = new URLSearchParams(context.url.search);
		search.delete("v");
		let pageAddress = search.size > 0 ? `${pagePath}?${search}` : pagePath;
		let env = currentEnv();
		if (pagePath.endsWith(".png") || !env) return next();

		let html = await renderPage(fetchPage, pageAddress);
		let content = html === null ? null : readSocialCard(html, pagePath);
		if (!content) return next();

		let cards = cardStorage();
		let key = socialCardKey(content);
		let stored = await cards.get(key);
		let tag = cardTag(content, pagePath);
		let cacheControl = PAGE_CACHE_CONTROL;
		if (content.kind === "post") cacheControl = POST_CACHE_CONTROL;
		else if (content.kind === "listing") cacheControl = LISTING_CACHE_CONTROL;
		if (stored) return png(stored, tag, cacheControl);

		let [{ socialCardFonts }, { renderSocialCard }] = await Promise.all([
			import("~/app/initializers/social-card-fonts"),
			import("~/app/services/social-card-image"),
		]);
		let fonts = socialCardFonts();
		if (fonts.status === "failure") {
			currentLog()?.fail(fonts.error, { path: pagePath });
			return new Response("The card's fonts could not be read\n", { status: 500 });
		}
		let bytes = await renderSocialCard(content, fonts.data);
		if (bytes.status === "failure") {
			currentLog()?.fail(bytes.error, { path: pagePath });
			return new Response("The card could not be rendered\n", { status: 500 });
		}
		let card = new File([bytes.data.slice()], `${socialCardVersion(key)}.png`, {
			type: "image/png",
		});
		env.waitUntil(Promise.resolve(cards.set(key, card)));
		currentLog()?.set({ socialCard: { path: pagePath, rendered: true } });
		return png(card, tag, cacheControl);
	};
}

/**
 * Renders the page through the blog's own router as an anonymous visitor asking for HTML,
 * or `null` when the path is not a page that answers 200.
 */
async function renderPage(
	fetchPage: (request: Request) => Promise<Response>,
	pagePath: string,
): Promise<string | null> {
	let request = new Request(new URL(pagePath, PROFILE.canonical.origin), {
		headers: { accept: "text/html" },
	});
	let response = await fetchPage(request);
	if (response.status !== 200) return null;
	if (!response.headers.get("content-type")?.includes("text/html")) return null;
	return await response.text();
}

/**
 * The cache tag the card's page carries, so the purge that clears the page clears its card:
 * a post's own tag, the post list's for a listing, and a story's for a quote from it.
 */
function cardTag(content: SocialCard.Content, pagePath: string): CacheTag {
	if (content.kind === "post") {
		let [, postType = "", postSlug = ""] = pagePath.split("/");
		return TAGS.post(postType, postSlug);
	}
	if (content.kind === "listing") return TAGS.postList();
	if (content.kind === "quote") return TAGS.story(pagePath.split("/")[2] ?? "");
	return TAGS.page(pagePath);
}

/** The card as an image response, tagged like its page and cacheable by any shared cache. */
function png(file: File, tag: CacheTag, cacheControl: string): Response {
	return new Response(file.stream(), {
		headers: {
			"content-type": "image/png",
			"content-length": String(file.size),
			"cache-control": cacheControl,
			"cache-tag": cacheTag([tag]),
		},
	});
}
