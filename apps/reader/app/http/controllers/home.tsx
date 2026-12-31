/**
 * Home controller for `/`. It shows a visitor the reader at work — the queue, a post read in
 * place, a feed's own page — and argues each claim with the product doing it, and sends a
 * signed-in reader straight to their queue. It is also where `requireUser` redirects.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { SEO, productSchema, publisherSchema } from "~/app/initializers/seo";
import { devLoginEnabled } from "~/app/services/dev-login";
import { visitLanding } from "~/app/services/support/reach";
import { HOME_FEATURE_SLUGS, FEATURE_KEYS } from "~/config/marketing";
import { landingTranslate } from "~/resources/components/marketing/figures";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout from "~/resources/layouts/marketing";
import Home from "~/resources/views/home/home";
import routes from "~/routes/web";

/** The FAQ's questions, in the order a visitor asks them. */
const FAQ_KEYS = ["anyFeed", "free", "over", "apps", "move", "privacy"] as const;

/**
 * GET / — the landing page for a visitor, or a redirect to the queue for a signed-in
 * reader, since the landing has nothing to tell somebody who already reads here.
 */
export default createAction(routes.home, (ctx) => {
	let viewer = getViewer();
	if (viewer) {
		/** A visitor is sent to the first page the reader they are helping allowed. */
		let landing = viewer.visit ? visitLanding(viewer.visit.permissions) : null;
		return redirect(landing ?? routes.reading.index.href(), { status: redirect.Status.SeeOther });
	}

	let t = landingTranslate(ctx.intl, ctx.locale);

	let faqs = FAQ_KEYS.map((key) => ({
		key,
		question: t(`landing.faq.${key}.q`),
		answer: t(`landing.faq.${key}.a`),
	}));

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("landing.meta.title")}
			description={t("landing.meta.description")}
			locale={ctx.locale}
			seo={{
				canonical: SEO.canonical(ctx.url),
				schema: [
					publisherSchema(),
					SEO.schema.website({ description: t("landing.meta.description") }),
					productSchema({
						name: t("app.name"),
						description: t("landing.meta.description"),
						url: routes.home.href(),
						featureList: HOME_FEATURE_SLUGS.map((slug) =>
							t(`landing.features.cards.${FEATURE_KEYS[slug]}.title`),
						),
						offer: {
							price: "0",
							priceCurrency: "USD",
							description: t("settings.plan.names.free"),
						},
					}),
					SEO.schema.faq(faqs.map(({ question, answer }) => ({ question, answer }))),
				],
			}}
		>
			<MarketingLayout t={t} isSignedIn={false} devLogin={devLoginEnabled(ctx.url)}>
				<Home t={t} intl={ctx.intl} locale={ctx.locale} faqs={faqs} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
