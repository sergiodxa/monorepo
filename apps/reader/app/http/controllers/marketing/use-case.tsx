/**
 * The way-of-reading page at `/for/:slug`: the queue somebody reading that way wakes up to,
 * the three features that carry it, a spotlight on the one that matters most, and their
 * questions. One template feeds every slug in `config/marketing.ts`; any other is a 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import { isAuthenticated } from "~/app/http/middleware/auth";
import { SEO, productSchema } from "~/app/initializers/seo";
import { FEATURE_KEYS, USE_CASE_SLUGS, isSlug } from "~/config/marketing";
import { landingTranslate } from "~/resources/components/marketing/figures";
import { useCaseCopy } from "~/resources/components/marketing/page-copy";
import { USE_CASES } from "~/resources/components/marketing/use-cases";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout from "~/resources/layouts/marketing";
import UseCasePage from "~/resources/views/use-case/use-case";
import routes from "~/routes/web";

/** GET /for/:slug — the page for one way of reading, or the 404 document. */
export default createAction(routes.marketing.useCase, (ctx) => {
	let slug = ctx.params.slug;
	if (!isSlug(USE_CASE_SLUGS, slug)) return defaultHandler(ctx);

	let t = landingTranslate(ctx.intl, ctx.locale);
	let page = useCaseCopy(slug);
	let content = USE_CASES[slug];
	let isSignedIn = isAuthenticated();

	let faqs = (["one", "two"] as const).map((item) => ({
		key: item,
		question: t(page(`faq.${item}.q`)),
		answer: t(page(`faq.${item}.a`)),
	}));

	let path = routes.marketing.useCase.href({ slug });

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
						featureList: content.features.map((feature) =>
							t(`landing.features.cards.${FEATURE_KEYS[feature]}.title`),
						),
					}),
					SEO.schema.faq(faqs.map(({ question, answer }) => ({ question, answer }))),
				],
			}}
		>
			<MarketingLayout t={t} isSignedIn={isSignedIn}>
				<UseCasePage t={t} intl={ctx.intl} slug={slug} isSignedIn={isSignedIn} faqs={faqs} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
