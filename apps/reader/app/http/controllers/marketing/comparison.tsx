/**
 * The comparison page at `/vs/:slug`: an honest table against one other reader, the reasons
 * to switch, where the other reader is the better choice, and how a list moves across with
 * OPML. Each table holds only rows confirmed on the other product's own pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import { isAuthenticated } from "~/app/http/middleware/auth";
import { SEO, productSchema } from "~/app/initializers/seo";
import { COMPARISON_SLUGS, isSlug } from "~/config/marketing";
import { landingTranslate } from "~/resources/components/marketing/figures";
import { comparisonCopy } from "~/resources/components/marketing/page-copy";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout from "~/resources/layouts/marketing";
import ComparisonPage from "~/resources/views/comparison/comparison";
import routes from "~/routes/web";

/** GET /vs/:slug — the comparison with one other reader, or the 404 document. */
export default createAction(routes.marketing.comparison, (ctx) => {
	let slug = ctx.params.slug;
	if (!isSlug(COMPARISON_SLUGS, slug)) return defaultHandler(ctx);

	let t = landingTranslate(ctx.intl, ctx.locale);
	let page = comparisonCopy(slug);
	let isSignedIn = isAuthenticated();

	let faqs = (["one", "two"] as const).map((item) => ({
		key: item,
		question: t(page(`faq.${item}.q`)),
		answer: t(page(`faq.${item}.a`)),
	}));

	let path = routes.marketing.comparison.href({ slug });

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
						featureList: (["one", "two", "three"] as const).map((item) =>
							t(page(`reasons.${item}.title`)),
						),
					}),
					SEO.schema.faq(faqs.map(({ question, answer }) => ({ question, answer }))),
				],
			}}
		>
			<MarketingLayout t={t} isSignedIn={isSignedIn}>
				<ComparisonPage t={t} intl={ctx.intl} slug={slug} isSignedIn={isSignedIn} faqs={faqs} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
