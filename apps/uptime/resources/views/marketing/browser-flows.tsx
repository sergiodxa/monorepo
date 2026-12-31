/**
 * The browser flows landing's content: the specs themselves, how a real browser differs from an
 * HTTP check, what a run costs apart from pings, and the steps to the first one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { LinkButton } from "@sdxc/ui";

import { FREE_TRIAL_DAYS } from "~/config/pricing";
import ClosingBand from "~/resources/components/marketing/closing-band";
import QuestionsBand from "~/resources/components/marketing/questions-band";
import { browserFlowsPage } from "~/resources/content/browser-flows";
import BrowserFlowsContrast from "~/resources/views/marketing/browser-flows/contrast";
import BrowserFlowsExamples from "~/resources/views/marketing/browser-flows/examples";
import BrowserFlowsHero from "~/resources/views/marketing/browser-flows/hero";
import BrowserFlowsPricing from "~/resources/views/marketing/browser-flows/pricing";
import BrowserFlowsSteps from "~/resources/views/marketing/browser-flows/steps";
import routes from "~/routes/web";

namespace BrowserFlowsView {
	export interface Props {
		isSignedIn: boolean;
		t: Translate;
	}
}

/** Renders the page, ending on the free check for a visitor who is not ready to sign up. */
export default function BrowserFlowsView(handle: Handle<BrowserFlowsView.Props>) {
	return () => {
		let { isSignedIn, t } = handle.props;
		let page = browserFlowsPage;
		let tryLabel = t("landing.hero.cta.try", { days: FREE_TRIAL_DAYS });

		return (
			<>
				{" "}
				<BrowserFlowsHero isSignedIn={isSignedIn} t={t} />
				<BrowserFlowsExamples />
				<BrowserFlowsContrast />
				<BrowserFlowsPricing t={t} />
				<BrowserFlowsSteps t={t} />
				<QuestionsBand
					badge={t("landing.faq.badge")}
					title={t("browserFlows.faq.title")}
					description={t("browserFlows.faq.description")}
					items={page.faqs}
				/>
				<ClosingBand
					id="start"
					isSignedIn={isSignedIn}
					title={page.finalCta.title}
					description={page.finalCta.body}
					startLabel={t("landing.header.nav.cta.out")}
					dashboardLabel={t("landing.header.nav.cta.in")}
					secondary={
						isSignedIn ? null : (
							<LinkButton
								href={routes.trial.check.index.href()}
								color="neutral"
								variant="ghost"
								size="lg"
							>
								{tryLabel}
							</LinkButton>
						)
					}
				/>
			</>
		);
	};
}
