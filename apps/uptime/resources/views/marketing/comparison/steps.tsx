/**
 * How a team moves over, as a timeline beside a product scene the hero has not shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { RemixNode, Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { FeatureBand, LandingHeader, StepList } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import { COMPARISON_MOCKUPS } from "~/resources/components/marketing/product-mockups";
import { AlertsScene, MonitorsScene } from "~/resources/components/marketing/product-scenes";

/**
 * The scene beside the getting-started steps: the monitor list their last step lands on,
 * or the alert history when the hero already shows the monitors dashboard, so the page
 * never draws the same screen twice.
 */
function stepsScene(slug: string, t: Translate): RemixNode {
	let upLabel = t("statusPage.status.operational");
	if ((COMPARISON_MOCKUPS[slug] ?? "dashboard") !== "dashboard") {
		return <MonitorsScene upLabel={upLabel} />;
	}
	return (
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
	);
}

namespace ComparisonSteps {
	export interface Props {
		slug: string;
		steps: MarketingContent.Step[];
		t: Translate;
	}
}

/** Renders the steps and the scene the page's slug picks. */
export default function ComparisonSteps(handle: Handle<ComparisonSteps.Props>) {
	return () => {
		let { slug, steps, t } = handle.props;

		return (
			<FeatureBand id="how-it-works" layout="split" lean="media" tone="tinted" mix={[viewReveal()]}>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.comparison.stepsBadge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.comparison.gettingStartedTitle")}</LandingHeader.Title>
					</LandingHeader>
					<StepList variant="timeline">
						{steps.map((step) => (
							<StepList.Item key={step.title}>
								<StepList.Title>{step.title}</StepList.Title>
								<StepList.Body>{step.description}</StepList.Body>
							</StepList.Item>
						))}
					</StepList>
				</FeatureBand.Copy>
				<FeatureBand.Media>{stepsScene(slug, t)}</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
