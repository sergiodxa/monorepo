/**
 * `/features/:slug` controller. Looks up the slug in `resources/content/marketing.ts`'s
 * `features` record and renders the feature page on the landing components the home uses;
 * an unknown slug renders the same 404 the router's `defaultHandler` uses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { productPageSchema, SEO } from "~/app/initializers/seo";
import { features, isFeatureSlug } from "~/resources/content/marketing";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import FeatureView from "~/resources/views/marketing/feature";
import NotFoundView from "~/resources/views/not-found";
import routes from "~/routes/web";

/**
 * GET /features/:slug — a feature marketing page. The schema `name` strips the
 * meta title's "| Uptime …" suffix: a schema name just names the capability, where
 * the page `<title>` also has to place it in the site.
 */
export default createAction(routes.marketing.feature, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);

	if (slug === "browser-flows") {
		return redirect(routes.browserFlows.href(), { status: redirect.Status.Permanent });
	}

	let t = ctx.intl.t;
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(t);

	let content = features[slug];
	if (!content || !isFeatureSlug(slug)) {
		let props = {
			title: t("notFound.title"),
			description: t("notFound.description"),
		};
		return ctx.render(
			<DocumentLayout assets={ctx.assets} title={props.title} locale={ctx.locale}>
				<NotFoundView {...props} goBackHomeLabel={t("notFound.goBackHome")} />
			</DocumentLayout>,
			{ status: 404 },
		);
	}

	let schemaName = content.metaTitle.split("|")[0]?.trim() || content.metaTitle;

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={content.metaTitle}
			locale={ctx.locale}
			seo={{
				description: content.metaDescription,
				canonical: SEO.canonical(ctx.url),
				schema: productPageSchema({
					name: schemaName,
					description: content.metaDescription,
					url: ctx.url,
					featureList: content.features.map((feature) => feature.title),
					faqs: content.faqs,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<FeatureView slug={slug} content={content} isSignedIn={isSignedIn} t={t} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
