/**
 * `GET /schemas` — every JSON Schema the site serves: what each one describes, the package it
 * comes from and the address to reference it by. It reads the published list, so a schema or
 * a version added there appears here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo } from "~/app/initializers/seo";
import { buildPackagesNav } from "~/app/services/navigation";
import { PUBLISHED_SCHEMAS } from "~/resources/content/schemas";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import SchemasView from "~/resources/views/schemas";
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
					<SchemasView description={DESCRIPTION} schemas={PUBLISHED_SCHEMAS} />
				</DocsLayout>
			</DocumentLayout>,
		),
	);
});
