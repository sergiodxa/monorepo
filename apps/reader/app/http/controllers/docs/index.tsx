/**
 * The help hub at `/docs`. It routes rather than explains: where a new reader starts, the
 * questions people arrive with, and every section with a line on what it covers, all
 * read from the one registry the sidebar draws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { isAuthenticated } from "~/app/http/middleware/auth";
import { SEO } from "~/app/initializers/seo";
import { landingTranslate } from "~/resources/components/marketing/figures";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import HelpHub from "~/resources/views/docs/hub";
import routes from "~/routes/web";

export default createAction(routes.docs.index, (ctx) => {
	let t = landingTranslate(ctx.intl, ctx.locale);
	let path = routes.docs.index.href();

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("docs.title")}
			description={t("docs.hub.lead")}
			locale={ctx.locale}
			seo={{
				canonical: SEO.canonical(path),
				schema: SEO.schema.webPage({
					name: t("docs.hub.title"),
					description: t("docs.hub.lead"),
					url: path,
					inLanguage: ctx.locale,
				}),
			}}
		>
			<DocsLayout t={t} isSignedIn={isAuthenticated()} activePath={path}>
				<HelpHub t={t} />
			</DocsLayout>
		</DocumentLayout>,
	);
});
