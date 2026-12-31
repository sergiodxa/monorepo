/**
 * A feature page's content, drawn from its record in `resources/content/marketing.ts`: the
 * product in the hero, the capability's figures and details, the steps beside a scene of their
 * own, and its questions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import type { FeatureSlug, MarketingContent } from "~/resources/content/marketing";

import { FREE_TRIAL_DAYS } from "~/config/pricing";
import ClosingBand from "~/resources/components/marketing/closing-band";
import FigureBand from "~/resources/components/marketing/figure-band";
import PageHero from "~/resources/components/marketing/page-hero";
import ProductMockup, { FEATURE_MOCKUPS } from "~/resources/components/marketing/product-mockups";
import QuestionsBand from "~/resources/components/marketing/questions-band";
import FeatureCapabilities from "~/resources/views/marketing/feature/capabilities";
import FeatureSteps from "~/resources/views/marketing/feature/steps";

namespace FeatureView {
	export interface Props {
		/** The page's slug, which picks the mockup in the hero and the scene beside the steps. */
		slug: FeatureSlug;
		content: MarketingContent.Page;
		isSignedIn: boolean;
		t: Translate;
	}
}

/** Renders the page, leading a visitor to the free check and a teammate to the dashboard. */
export default function FeatureView(handle: Handle<FeatureView.Props>) {
	return () => {
		let { content, isSignedIn, slug, t } = handle.props;

		return (
			<>
				{" "}
				<PageHero
					content={content}
					isSignedIn={isSignedIn}
					media={<ProductMockup area={FEATURE_MOCKUPS[slug] ?? "dashboard"} t={t} />}
					labels={{
						start: t("landing.header.nav.cta.out"),
						dashboard: t("landing.header.nav.cta.in"),
						pricing: t("landing.hero.cta.pricing"),
						try: t("landing.hero.cta.try", { days: FREE_TRIAL_DAYS }),
					}}
				/>
				{content.trustIndicators ? <FigureBand figures={content.trustIndicators} /> : null}
				<FeatureCapabilities slug={slug} content={content} t={t} />
				<FeatureSteps slug={slug} content={content} t={t} />
				<QuestionsBand
					badge={t("landing.marketingPage.faqBadge")}
					title={t("landing.marketingPage.faqTitle")}
					description={t("landing.marketingPage.faqDescription")}
					items={content.faqs}
					tone="tinted"
				/>
				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={t("landing.marketingPage.finalCtaTitle")}
					description={t("landing.finalCta.body")}
					startLabel={t("landing.header.nav.cta.out")}
					dashboardLabel={t("landing.header.nav.cta.in")}
				/>
			</>
		);
	};
}
