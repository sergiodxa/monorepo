/**
 * Answers a request for a wiki's address: finds what it leads to, prepares the screen, draws it and hands
 * it to the app's document with the status and cache headers. The article renderer and the theme are given
 * to it, so each is replaced on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestContext } from "@remix-run/fetch-router";

import { conditional } from "@sdxc/http/cache";
import { redirect, text } from "@sdxc/http/response";
import { InternalServerError, NotFound, Ok } from "@sdxc/http/status-code";
import { currentLog } from "@sdxc/logger";
import { isFailure } from "@sdxc/result";

import type { WikiOptions } from "../contracts.js";

import { classic } from "../theme/classic.js";
import { stylesheet } from "../theme/stylesheet.js";

import type { Prepared, Renderers, ScreenError } from "./frame.js";

import { cacheHeaders } from "./caching.js";
import { createScreenContext } from "./frame.js";
import { readListQuery } from "./list-query.js";
import { prepareList } from "./list-screens.js";
import { prepareMissing, preparePage } from "./page-screens.js";
import { resolve } from "./resolve.js";

/**
 * @param options - The wiki's options, already checked
 * @param renderers - What renders a page's text and draws a screen
 * @returns A handler for every address of the wiki. A failure answers a 500 that says nothing of its
 *   cause, which is recorded in the request's log.
 */
export function createResponder(
	options: WikiOptions,
	renderers: Renderers,
): (context: RequestContext) => Promise<Response> {
	let { source, version, theme = classic() } = options;
	let screens = createScreenContext(options, renderers.renderArticle);
	let { addresses, codes, fallback } = screens;

	async function fail(error: ScreenError): Promise<Response> {
		currentLog()?.fail(error);
		return text(InternalServerError.statusText, {
			...InternalServerError,
			headers: await cacheHeaders("failure", [], version),
		});
	}

	async function draw(
		context: RequestContext,
		{ screen, about, color }: Prepared,
		init: ResponseInit,
	): Promise<Response> {
		let body = renderers.renderScreen(screen, theme, options.components ?? {});
		if (isFailure(body)) return await fail(body.error);

		return await options.render(
			context,
			{
				...about,
				language: screen.language,
				stylesheet: stylesheet(theme, color),
				body: body.data,
			},
			init,
		);
	}

	/** Leads to the home page when the wiki has nowhere else to go. */
	async function random(language: string): Promise<Response> {
		let page = await source.pages.random(language);
		if (isFailure(page)) return await fail(page.error);
		let location =
			page.data === null ? addresses.home(language) : addresses.page(page.data.slug, language);
		return redirect(location, {
			status: redirect.Status.Temporary,
			headers: await cacheHeaders("random", [], version),
		});
	}

	return async function respond(context) {
		let { pathname, search, searchParams } = context.url;
		let resolved = await resolve(pathname, {
			source,
			addresses,
			fallback,
			translations: codes.slice(1),
		});
		if (isFailure(resolved)) return await fail(resolved.error);

		let resolution = resolved.data;
		if (resolution.kind === "random") return await random(resolution.language);
		if (resolution.kind === "redirect") {
			return redirect(resolution.location + search, {
				status: resolution.permanent ? redirect.Status.Permanent : redirect.Status.Temporary,
				headers: await cacheHeaders("redirect", [pathname], version),
			});
		}

		if (resolution.kind === "missing") {
			let missing = await prepareMissing(screens, resolution, pathname);
			if (isFailure(missing)) return await fail(missing.error);
			return await draw(context, missing.data, {
				...NotFound,
				headers: await cacheHeaders("missing", [pathname], version),
			});
		}

		let searching = resolution.kind === "search";
		let query = readListQuery(searchParams, searching);
		let headers = await cacheHeaders(
			searching ? "search" : "page",
			resolution.kind === "page" ? [pathname] : [pathname, query.words, query.cursor],
			version,
		);
		let current = await conditional(context.request, new Response(null, { ...Ok, headers }));
		if (current.status !== Ok.status) return current;

		let prepared =
			resolution.kind === "page"
				? await preparePage(screens, resolution)
				: await prepareList(screens, resolution, query);
		if (isFailure(prepared)) return await fail(prepared.error);
		return await draw(context, prepared.data, { ...Ok, headers });
	};
}
