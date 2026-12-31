/**
 * The page at `GET /mcp`: sells the agent surface with the mcp-bridge config itself, walks
 * through connecting a client, and hands a signed-in teammate the copy button and the way
 * to the dashboard where they mint a key carrying the `mcp` scope.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { productPageSchema, SEO } from "~/app/initializers/seo";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import McpView from "~/resources/views/marketing/mcp";
import routes from "~/routes/web";

/**
 * GET /mcp — the MCP landing. Every visitor sees the config and the steps; a signed-in
 * visitor also gets the copy button and the dashboard link in the hero, since they are the
 * one who can act on it now.
 */
export default createAction(routes.mcp.index, async (ctx) => {
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);
	let t = ctx.intl.t;

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("mcp.meta.title")}
			locale={ctx.locale}
			seo={{
				description: t("mcp.meta.description"),
				canonical: SEO.canonical(ctx.url),
				schema: productPageSchema({
					name: `${t("mcp.hero.title")} ${t("mcp.hero.highlight")}`,
					description: t("mcp.meta.description"),
					url: ctx.url,
					featureList: [t("mcp.tools.api"), t("mcp.tools.scopes"), t("mcp.tools.remote")],
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<McpView isSignedIn={isSignedIn} intl={ctx.intl} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
