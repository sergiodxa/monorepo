/**
 * The feature page at `/features/:slug`: one capability argued in full — the product window
 * it lives in, the facts behind it, the steps beside a second screen, and the questions it
 * raises. One template feeds every slug in `config/marketing.ts`; any other slug is a 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import { isAuthenticated } from "~/app/http/middleware/auth";
import { SEO, productSchema } from "~/app/initializers/seo";
import { FEATURE_SLUGS, isSlug } from "~/config/marketing";
import { landingTranslate } from "~/resources/components/marketing/figures";
import { featureCopy } from "~/resources/components/marketing/page-copy";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout from "~/resources/layouts/marketing";
import FeaturePage from "~/resources/views/feature/feature";
import routes from "~/routes/web";

/** Every feature page carries three facts, three steps and three questions. */
const TRIPLE = ["one", "two", "three"] as const;

/** GET /features/:slug — the feature's page, or the 404 document for a slug nobody wrote. */
export default createAction(routes.marketing.feature, (ctx) => {
	let slug = ctx.params.slug;
	if (!isSlug(FEATURE_SLUGS, slug)) return defaultHandler(ctx);

	let t = landingTranslate(ctx.intl, ctx.locale);
	let page = featureCopy(slug);
	let isSignedIn = isAuthenticated();

	let faqs = TRIPLE.map((item) => ({
		key: item,
		question: t(page(`faq.${item}.q`)),
		answer: t(page(`faq.${item}.a`)),
	}));

	let path = routes.marketing.feature.href({ slug });

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t(page("meta.title"))}
			description={t(page("meta.description"))}
			locale={ctx.locale}
			seo={{
				canonical: SEO.canonical(path),
				schema: [
					productSchema({
						name: t(page("meta.title")),
						description: t(page("meta.description")),
						url: path,
						featureList: TRIPLE.map((item) => t(page(`facts.${item}.title`))),
					}),
					SEO.schema.faq(faqs.map(({ question, answer }) => ({ question, answer }))),
				],
			}}
		>
			<MarketingLayout t={t} isSignedIn={isSignedIn}>
				<FeaturePage t={t} intl={ctx.intl} slug={slug} isSignedIn={isSignedIn} faqs={faqs} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
