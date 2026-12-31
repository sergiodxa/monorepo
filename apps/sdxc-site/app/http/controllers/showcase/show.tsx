/**
 * `GET /showcase/:slug` — one item's case study, read as a story: its headline and buttons to
 * open it and its source, a cover shot, then the Markdown with each highlighted screenshot set
 * between the paragraphs it illustrates, a rail of facts beside it, and what it is built from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { withBundleCache } from "~/app/http/caching";
import defaultHandler from "~/app/http/controllers/default-handler";
import { pageSchema, seo } from "~/app/initializers/seo";
import { tableOfContents } from "~/app/services/article";
import {
	DARK_SCHEME,
	LIGHT_SCHEME,
	darkScreenshotSrc,
	versionedShotSrc,
	readCaseStudy,
} from "~/app/services/case-studies";
import SiteHeader from "~/resources/components/site-header";
import DocumentLayout from "~/resources/layouts/document";
import CaseStudyView from "~/resources/views/showcase/case-study";
import routes from "~/routes/web";

/** Renders the case study, or the site's 404 for a slug with none. */
export default createAction(routes.showcase.show, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);
	let result = await readCaseStudy(slug);
	if (isFailure(result)) {
		ctx.log.fail(result.error, { slug });
		return defaultHandler(ctx);
	}
	if (result.data === null) return defaultHandler(ctx);

	let { document, item, usage } = result.data;
	let title = `${item.title} — Showcase — sdxc`;
	let anchors = [
		...tableOfContents(document).filter((anchor) => anchor.level === 2),
		...(usage.packages.length > 0 ? [{ id: "built-with", text: "Built with", level: 2 }] : []),
	];

	let preloads =
		item.cover === null
			? []
			: [
					{ href: versionedShotSrc(item.cover.src), media: LIGHT_SCHEME },
					{ href: versionedShotSrc(darkScreenshotSrc(item.cover.src)), media: DARK_SCHEME },
				];

	return await withBundleCache(ctx.request, async () => {
		let response = ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={title}
				description={item.summary}
				canonical={ctx.url.href}
				schema={pageSchema({
					name: item.headline,
					description: item.summary,
					url: seo.canonical(ctx.url),
					cardTitle: title,
				})}
				preloadImages={preloads}
			>
				<SiteHeader activePath={routes.showcase.index.href()} />

				<CaseStudyView document={document} item={item} usage={usage} anchors={anchors} />
			</DocumentLayout>,
		);

		if (preloads.length > 0) response.headers.set("Link", imagePreloadLinks(preloads));
		return response;
	});
});

/**
 * The cover's preloads as a `Link` header, so the browser, or an edge sending `103 Early
 * Hints`, starts the image before the HTML arrives; each keeps its `media`, so a reader fetches
 * only the capture their color scheme shows.
 *
 * @example imagePreloadLinks([{ href: "/a.webp", media: "(prefers-color-scheme: dark)" }]) // '</a.webp>; rel=preload; as=image; media="(prefers-color-scheme: dark)"; fetchpriority=high'
 */
function imagePreloadLinks(preloads: Array<{ href: string; media: string }>): string {
	return preloads
		.map(
			({ href, media }) => `<${href}>; rel=preload; as=image; media="${media}"; fetchpriority=high`,
		)
		.join(", ");
}
