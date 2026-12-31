/**
 * The page `/for/:slug` and `/use-cases/:slug` share: the hero over a product mockup, the
 * page's product figures, linked capability cards, an optional spotlight with a product
 * scene, the steps to start, the FAQ and the closing band, all driven by a content record.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import type { MarketingContent } from "~/resources/content/marketing";

import { FREE_TRIAL_DAYS } from "~/config/pricing";
import ClosingBand from "~/resources/components/marketing/closing-band";
import FigureBand from "~/resources/components/marketing/figure-band";
import FlowRunsTicker from "~/resources/components/marketing/flow-runs-ticker";
import PageHero from "~/resources/components/marketing/page-hero";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import {
	AlertsScene,
	MonitorsScene,
	StatusPageScene,
} from "~/resources/components/marketing/product-scenes";
import QuestionsBand from "~/resources/components/marketing/questions-band";
import SolutionCapabilities from "~/resources/views/marketing/solution/capabilities";
import SolutionSpotlight from "~/resources/views/marketing/solution/spotlight";
import SolutionSteps from "~/resources/views/marketing/solution/steps";

namespace SolutionPageView {
	export interface Props {
		content: MarketingContent.Page;
		/** Swaps the hero's free-trial link for the signed-in dashboard link. */
		isSignedIn: boolean;
		chrome: Chrome;
		/** The product mockup the hero shows: the area this audience or use case leans on. */
		media: RemixNode;
	}

	/** The translated strings and scenes every solution page renders around its content. */
	export interface Chrome {
		startLabel: string;
		dashboardLabel: string;
		pricingLabel: string;
		/** The free-trial label, with the trial length read from the pricing module. */
		tryLabel: string;
		learnMoreLabel: string;
		everythingBadge: string;
		everythingTitle: string;
		everythingDescription: string;
		howItWorksBadge: string;
		howItWorksTitle: string;
		howItWorksDescription: string;
		faqBadge: string;
		faqTitle: string;
		faqDescription: string;
		finalCtaTitle: string;
		finalCtaBody: string;
		/** Each spotlight scene, already labelled in the request's language. */
		scenes: Record<MarketingContent.SpotlightScene, RemixNode>;
	}
}

/**
 * Resolves every string and scene {@link SolutionPageView} needs, so both controllers share
 * one set of `t()` calls. Scene copy reuses the status page and alert email keys, so a
 * scene reads exactly as the product UI it depicts.
 */
export function buildSolutionPageChrome(t: Translate): SolutionPageView.Chrome {
	let upLabel = t("statusPage.status.operational");

	return {
		startLabel: t("landing.hero.cta.out"),
		dashboardLabel: t("landing.hero.cta.in"),
		pricingLabel: t("landing.hero.cta.pricing"),
		tryLabel: t("landing.hero.cta.try", { days: FREE_TRIAL_DAYS }),
		learnMoreLabel: t("landing.features.learnMore"),
		everythingBadge: t("landing.marketingPage.everythingBadge"),
		everythingTitle: t("landing.marketingPage.everythingTitle"),
		everythingDescription: t("landing.marketingPage.everythingDescription"),
		howItWorksBadge: t("landing.marketingPage.howItWorksBadge"),
		howItWorksTitle: t("landing.marketingPage.howItWorksTitle"),
		howItWorksDescription: t("landing.marketingPage.howItWorksDescription"),
		faqBadge: t("landing.marketingPage.faqBadge"),
		faqTitle: t("landing.marketingPage.faqTitle"),
		faqDescription: t("landing.marketingPage.faqDescription"),
		finalCtaTitle: t("landing.marketingPage.finalCtaTitle"),
		finalCtaBody: t("landing.finalCta.body"),
		scenes: {
			monitors: <MonitorsScene upLabel={upLabel} />,
			alerts: (
				<AlertsScene
					down={t("emails.alert.heading", {
						monitor: "api.example.com",
						status: t("emails.alert.status.down"),
					})}
					recovered={t("emails.alert.heading", {
						monitor: "api.example.com",
						status: t("emails.alert.status.up"),
					})}
					downLabel={t("statusPage.status.down")}
					upLabel={upLabel}
				/>
			),
			"status-page": <StatusPageScene banner={t("statusPage.banner.operational")} />,
			"alert-channels": <ProductMockup area="alerts" t={t} />,
			maintenance: <ProductMockup area="maintenance" t={t} />,
			flow: <FlowRunsTicker t={t} />,
		},
	};
}

/**
 * Renders a solution page. Bands alternate plain and tinted from the hero down, whether or
 * not the page has a spotlight.
 */
export default function SolutionPageView(handle: Handle<SolutionPageView.Props>) {
	return () => {
		let { chrome, content, isSignedIn, media } = handle.props;
		let { spotlight } = content;

		let stepsTone: "plain" | "tinted" = spotlight ? "tinted" : "plain";
		let faqTone: "plain" | "tinted" = spotlight ? "plain" : "tinted";

		return (
			<>
				<PageHero
					content={content}
					isSignedIn={isSignedIn}
					media={media}
					labels={{
						start: chrome.startLabel,
						dashboard: chrome.dashboardLabel,
						pricing: chrome.pricingLabel,
						try: chrome.tryLabel,
					}}
				/>

				{content.trustIndicators ? <FigureBand figures={content.trustIndicators} /> : null}

				<SolutionCapabilities
					features={content.features}
					labels={{
						badge: chrome.everythingBadge,
						title: chrome.everythingTitle,
						description: chrome.everythingDescription,
						learnMore: chrome.learnMoreLabel,
					}}
				/>

				{spotlight ? (
					<SolutionSpotlight spotlight={spotlight} media={chrome.scenes[spotlight.scene]} />
				) : null}

				<SolutionSteps
					steps={content.steps}
					tone={stepsTone}
					labels={{
						badge: chrome.howItWorksBadge,
						title: chrome.howItWorksTitle,
						description: chrome.howItWorksDescription,
					}}
				/>

				<QuestionsBand
					badge={chrome.faqBadge}
					title={chrome.faqTitle}
					description={chrome.faqDescription}
					items={content.faqs}
					tone={faqTone}
				/>

				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={chrome.finalCtaTitle}
					description={chrome.finalCtaBody}
					startLabel={chrome.startLabel}
					dashboardLabel={chrome.dashboardLabel}
				/>
			</>
		);
	};
}
