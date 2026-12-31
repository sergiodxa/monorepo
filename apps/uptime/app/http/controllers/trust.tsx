/**
 * `/trust` — how the monitoring actually works, and who runs it. Monitoring is bought on
 * trust before it is bought on features: a false alarm costs the same credibility as a
 * missed one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { SEO } from "~/app/initializers/seo";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import TrustView from "~/resources/views/marketing/trust";
import routes from "~/routes/web";

/**
 * GET /trust — the trust and reliability page. The accountability facts lead as cards and the
 * regions as their own band; the policies that need reading in full stay prose in one
 * `<article>` at reading measure, the only part the no-guarantee claim checks scan.
 */
export default createAction(routes.trust, async (ctx) => {
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);
	let t = ctx.intl.t;

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("trust.meta.title")}
			locale={ctx.locale}
			seo={{
				description: t("trust.meta.description"),
				canonical: SEO.canonical(ctx.url),
				schema: SEO.schema.webPage({
					name: t("trust.heading"),
					description: t("trust.meta.description"),
					url: ctx.url.href,
					inLanguage: ctx.locale,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<TrustView isSignedIn={isSignedIn} t={t} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
