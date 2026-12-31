/**
 * Public status page controller — loads a page by slug (private pages 404, since this
 * route is their only access path) and renders every attached monitor's status and 90-day
 * uptime bar, through the page's Liquid theme when one is on, cached per {@link withCachePolicy
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { conditional, etag, vary } from "@sdxc/http/cache";
import { notFound } from "@sdxc/http/response/html";
import { isFailure, isSuccess } from "@sdxc/result";
import { cacheTag } from "@sdxc/workers-cache";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { STATUS_PAGE, TAGS } from "~/app/initializers/cache";
import { SEO } from "~/app/initializers/seo";
import { apportionCostByTeam } from "~/app/services/cost";
import { loadStatusCard, socialCardHash, socialCardUrl } from "~/app/services/social-card";
import { loadStatusPageOverview } from "~/app/services/status-page-overview";
import { renderTheme } from "~/app/services/status-page-theme";
import {
	loadIncidentStarts,
	themeUrls,
	themeVariables,
	upcomingMaintenance,
} from "~/app/services/status-page-theme-variables";
import DocumentLayout from "~/resources/layouts/document";
import PublicStatusPage from "~/resources/views/status-pages/public-page";
import { themeComponents } from "~/resources/views/status-pages/theme-components";
import routes from "~/routes/web";

/**
 * How long any cache may reuse the rendered page, in milliseconds — matches
 * the KV TTL `getTeamHttpSummaries` reads through and the quantum
 * `renderedAt` rounds to, keeping the page current and its `ETag` stable.
 */
const CACHE_WINDOW_MS = 60_000;

/**
 * GET /status/:slug — the public view of a status page. Viewing it apportions
 * cost to the team that owns the page; its title and description
 * render as the team wrote them, carrying no translation.
 */
export default createAction(routes.statusPage, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);

	let page = await ctx.models.statusPages.findPublic(slug);
	if (!page) return notFound("Not Found");

	apportionCostByTeam([page.team_id]);

	let overview = await loadStatusPageOverview(ctx.models, page);
	let card = await loadStatusCard(ctx.models, page, overview);

	let now = Date.now();
	let maintenance = await upcomingMaintenance(ctx.models, page, overview, now);
	let urls = themeUrls(slug, ctx.url);
	/**
	 * The moment the page reports as its own, rounded down to the start of the
	 * current {@link CACHE_WINDOW_MS}. Rounding ties the reported time to the
	 * data's freshness window, keeping a repeat viewer's `ETag` stable within it.
	 */
	let renderedAt = new Date(Math.floor(Date.now() / CACHE_WINDOW_MS) * CACHE_WINDOW_MS);

	let themedBody = await renderPageTheme();

	/**
	 * The page's theme rendered with this request's data, or `null` for the built-in design:
	 * no theme is on, or it failed while running, as a reached limit does, which is logged.
	 */
	async function renderPageTheme(): Promise<RemixNode | null> {
		if (!page) return null;
		let theme = await ctx.models.statusPages.activeTheme(page);
		if (!theme) return null;
		let variables = themeVariables({
			page,
			overview,
			maintenance,
			incidentStarts: await loadIncidentStarts(ctx.models, overview),
			urls,
			t: ctx.intl.t,
			locale: ctx.locale,
			now,
			renderedAt,
		});
		let rendered = renderTheme(theme, variables, themeComponents(ctx.intl.t));
		if (isSuccess(rendered)) return rendered.data;
		ctx.log.warn("status_page.theme_failed", {
			status_page_id: page.id,
			message: rendered.error.message,
		});
		return null;
	}

	let response = await ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={page.title}
			locale={ctx.locale}
			profiles={false}
			seo={{
				description: page.description ?? page.title,
				canonical: SEO.canonical(ctx.url),
				og: {
					image: socialCardUrl(`/status/${slug}`, socialCardHash(card)),
					imageAlt: `${page.title}: ${card.since}`,
				},
				schema: SEO.schema.webPage({
					name: page.title,
					description: page.description ?? page.title,
					url: ctx.url.href,
					inLanguage: ctx.locale,
					dateModified: renderedAt,
				}),
			}}
		>
			{themedBody ?? (
				<PublicStatusPage
					page={page}
					overview={overview}
					maintenance={maintenance}
					urls={urls}
					now={now}
					renderedAt={renderedAt}
					t={ctx.intl.t}
					locale={ctx.locale}
				/>
			)}
		</DocumentLayout>,
	);

	return await withCachePolicy(ctx.request, response, slug);
});

/**
 * Gives a rendered page its HTTP cache policy and answers a still-current
 * client copy with a `304`. The status-page tag lets a configuration write
 * retire the copy immediately; `Vary` includes language so each locale keeps
 * its own entry.
 *
 * @param request - The incoming request, carrying the viewer's validators.
 * @param response - The rendered page.
 * @param slug - The public status page slug, naming the purge tag.
 * @returns The page with its policy and validator, or a `304` carrying no body.
 */
async function withCachePolicy(
	request: Request,
	response: Response,
	slug: string,
): Promise<Response> {
	let body = await response.text();

	let headers = new Headers(response.headers);
	headers.set("Cache-Control", STATUS_PAGE);
	headers.set("Cache-Tag", cacheTag([TAGS.statusPage(slug)]));
	vary(headers, ["Accept-Language"]);

	let tag = await etag(body, { weak: true });
	if (!isFailure(tag)) headers.set("ETag", tag.data);

	return await conditional(request, new Response(body, { status: response.status, headers }));
}
