/**
 * `GET /schemas` — every JSON Schema the site serves: what each one describes, the package it
 * comes from and the address to reference it by. It reads the published list, so a schema or
 * a version added there appears here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { font, overflowWrap, text, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import { createAction } from "remix/router";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo } from "~/app/initializers/seo";
import { buildPackagesNav } from "~/app/services/navigation";
import { pkgHref } from "~/app/services/package-sites";
import { absoluteUrl } from "~/config/constants";
import { PUBLISHED_SCHEMAS } from "~/resources/content/schemas";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

const DESCRIPTION =
	"The JSON Schemas the packages publish. Reference one by its URL to check a file in an editor, a CI step or another language.";

/** Renders the list. A schema's link loads as a document, since the browser reads JSON itself. */
export default createAction(routes.schemas.index, async (ctx) => {
	let tree = await buildPackagesNav();

	return await withBundleCache(ctx.request, () =>
		ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title="JSON Schemas — sdxc"
				description={DESCRIPTION}
				canonical={ctx.url.href}
				schema={pageSchema({
					name: "JSON Schemas",
					description: DESCRIPTION,
					url: seo.canonical(ctx.url),
					cardTitle: "JSON Schemas — sdxc",
				})}
				siteFooter={false}
			>
				<DocsLayout
					tree={tree}
					filterQuery={ctx.url.searchParams.get("filter")}
					activePath={routes.schemas.index.href()}
				>
					<article>
						<DocsPageHeader>
							<DocsPageHeader.Title>JSON Schemas</DocsPageHeader.Title>
							<DocsPageHeader.Description>{DESCRIPTION}</DocsPageHeader.Description>
						</DocsPageHeader>

						<ul mix={[m("2rem", 0, 0, 0), p(0), listStyle("none")]}>
							{PUBLISHED_SCHEMAS.map((schema) => (
								<li
									key={schema.name}
									mix={[
										vstack({ gap: 2, align: "stretch" }),
										p("1.5rem", 0),
										raw({ borderBlockStart: "1px solid var(--ui-neutral-border)" }),
									]}
								>
									<h2 mix={[m(0), text("lg"), weight("medium"), fg("neutral.emphasis")]}>
										{schema.name}
									</h2>
									<p mix={[m(0), fg("neutral")]}>{schema.description}</p>
									<p mix={[m(0), text("sm"), fg("neutral")]}>
										From <Link href={pkgHref.site(schema.package)}>@sdxc/{schema.package}</Link>
									</p>
									{schema.hrefs.map((href) => (
										<p key={href} mix={[m(0), text("sm"), font("mono"), overflowWrap("anywhere")]}>
											<Link href={href} data-rmx-document>
												{absoluteUrl(href)}
											</Link>
										</p>
									))}
								</li>
							))}
						</ul>
					</article>
				</DocsLayout>
			</DocumentLayout>,
		),
	);
});
