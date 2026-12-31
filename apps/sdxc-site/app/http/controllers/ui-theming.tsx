/**
 * `GET /pkg/ui/guides/theming` — the theme contract: every `--ui-*` variable, what it
 * controls, and which components read it, then the two schemes over the same names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { NavTree } from "~/app/services/navigation";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { THEMING_SUMMARY, THEMING_TITLE } from "~/app/services/catalogue-markdown";
import { CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { readTheme, THEMING_SLUG } from "~/app/services/theming";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import ThemingView, { tokensAnchor } from "~/resources/views/reference/theming";

/**
 * Renders the theming page.
 *
 * @param ctx - The request being answered.
 * @param tree - The `@sdxc/ui` site's tree, so the shell around the page still navigates.
 * @returns The rendered page, with the cache policy every generated page carries.
 */
export default async function themingPage(ctx: AppContext, tree: NavTree) {
	let theme = await readTheme();
	let markdownHref = pkgMarkdownHref.item("ui", "guides", THEMING_SLUG);

	let anchors: Anchor[] = [
		{ id: "roles", text: "Semantic roles", level: 2 },
		...theme.groups.map((group) => ({
			id: tokensAnchor(group.title),
			text: group.title,
			level: 3,
		})),
		{ id: "light", text: "Light", level: 2 },
		{ id: "dark", text: "Dark", level: 2 },
	];

	let activePath = pkgHref.item("ui", "guides", THEMING_SLUG);
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${THEMING_TITLE} — @sdxc/ui`}
					description={THEMING_SUMMARY}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: THEMING_TITLE,
							description: THEMING_SUMMARY,
							url: canonical,
							cardTitle: `${THEMING_TITLE} — @sdxc/ui`,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: "@sdxc/ui", url: pkgHref.site("ui") },
							],
							{ name: THEMING_TITLE, url: canonical },
						),
					]}
					siteFooter={false}
				>
					<DocsLayout
						tree={tree}
						filterQuery={ctx.url.searchParams.get("filter")}
						activePath={activePath}
						anchors={anchors}
						feedback={{ sent: isFeedbackSent(ctx.url) }}
					>
						<ThemingView
							title={THEMING_TITLE}
							theme={theme}
							href={activePath}
							markdownHref={markdownHref}
							markdownUrl={absoluteUrl(markdownHref)}
							sourceUrl={`${CATALOGUE_SOURCE_BASE}ui/src/theme.css`}
						/>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}
