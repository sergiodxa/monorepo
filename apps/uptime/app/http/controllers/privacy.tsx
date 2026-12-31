/**
 * Privacy Policy controller. Renders the static GDPR-oriented prose — covering data
 * collected, usage, sharing, retention, rights, security, cookies, and the Turnstile
 * bot protection on the public URL checker — inside the shared `MarketingLayout`
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { legalArticleSchema, SEO } from "~/app/initializers/seo";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import PrivacyView, { PRIVACY_UPDATED } from "~/resources/views/legal/privacy";
import routes from "~/routes/web";

/**
 * GET /privacy — the Privacy Policy page. Sets its Open Graph type to `article`
 * because the page carries a `lastUpdated` line and revision history, marking
 * it as a dated, versioned legal document.
 */
export default createAction(routes.legal.privacy, async (ctx) => {
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={ctx.intl.t("legal.privacy.meta.title")}
			locale={ctx.locale}
			seo={{
				description: ctx.intl.t("legal.privacy.meta.description"),
				canonical: SEO.canonical(ctx.url),
				og: { type: "article" },
				schema: legalArticleSchema({
					title: ctx.intl.t("legal.privacy.title"),
					description: ctx.intl.t("legal.privacy.meta.description"),
					url: ctx.url,
					updated: PRIVACY_UPDATED,
					inLanguage: ctx.locale,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<PrivacyView t={ctx.intl.t} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
