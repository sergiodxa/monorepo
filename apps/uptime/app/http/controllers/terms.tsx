/**
 * Terms of Service controller. Renders the static Terms of Service prose —
 * covering accounts, acceptable use, billing, data retention, service
 * availability, liability, and termination — inside the shared `MarketingLayout`
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { legalArticleSchema, SEO } from "~/app/initializers/seo";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import TermsView, { TERMS_UPDATED } from "~/resources/views/legal/terms";
import routes from "~/routes/web";

/**
 * GET /terms — the Terms of Service page. Its Open Graph type is `article`,
 * matching the `lastUpdated` line and revision history it carries. The
 * `<article>` wrapper only sets placement, leaving typography to `Typeset`.
 */
export default createAction(routes.legal.terms, async (ctx) => {
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={ctx.intl.t("legal.terms.meta.title")}
			locale={ctx.locale}
			seo={{
				description: ctx.intl.t("legal.terms.meta.description"),
				canonical: SEO.canonical(ctx.url),
				og: { type: "article" },
				schema: legalArticleSchema({
					title: ctx.intl.t("legal.terms.title"),
					description: ctx.intl.t("legal.terms.meta.description"),
					url: ctx.url,
					updated: TERMS_UPDATED,
					inLanguage: ctx.locale,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<TermsView t={ctx.intl.t} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
