/**
 * `/browser-flows` — the dedicated selling page for real-browser click-through
 * monitoring. Lives outside the shared `/features/:slug` template so the hero can
 * lead with the specs themselves and price the browser meter apart from pings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { productPageSchema, SEO } from "~/app/initializers/seo";
import { browserFlowsPage } from "~/resources/content/browser-flows";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import BrowserFlowsView from "~/resources/views/marketing/browser-flows";
import routes from "~/routes/web";

/** GET /browser-flows — the browser-flow product landing. */
export default createAction(routes.browserFlows, async (ctx) => {
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);
	let page = browserFlowsPage;
	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={page.metaTitle}
			locale={ctx.locale}
			seo={{
				description: page.metaDescription,
				canonical: SEO.canonical(ctx.url),
				schema: productPageSchema({
					name: "Browser Flow Monitoring",
					description: page.metaDescription,
					url: ctx.url,
					featureList: [
						"Real Browser Run sessions",
						"Accessibility role and name addressing",
						"Per-run metering separate from pings",
					],
					faqs: page.faqs,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<BrowserFlowsView isSignedIn={isSignedIn} t={ctx.intl.t} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
