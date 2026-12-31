/**
 * `/vs/:slug` controller. Renders the comparison page for the slug found in
 * `resources/content/marketing.ts`'s `comparisons` record: the head-to-head table, the
 * reasons to switch, the honest take, the cost comparison and the other comparisons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { productPageSchema, SEO } from "~/app/initializers/seo";
import { comparisons } from "~/resources/content/marketing";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import ComparisonView from "~/resources/views/marketing/comparison";
import NotFoundView from "~/resources/views/not-found";
import routes from "~/routes/web";

/** GET /vs/:slug — a competitor comparison marketing page. */
export default createAction(routes.marketing.comparison, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);
	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);
	let t = ctx.intl.t;

	let content = comparisons[slug];
	if (!content) {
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

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={content.metaTitle}
			locale={ctx.locale}
			seo={{
				description: content.metaDescription,
				canonical: SEO.canonical(ctx.url),
				schema: productPageSchema({
					name: t("landing.comparison.tableProductHeader"),
					description: content.metaDescription,
					url: ctx.url,
					featureList: content.features.map((feature) => feature.title),
					faqs: content.faqs,
				}),
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
				<ComparisonView
					slug={slug}
					content={content}
					isSignedIn={isSignedIn}
					t={t}
					locale={ctx.locale}
				/>
			</MarketingLayout>
		</DocumentLayout>,
	);
});
