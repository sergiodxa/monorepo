/**
 * The home page's band for sign-in and API flows, beside a diagram that walks through one run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import { FLOW_INTERVALS_SECONDS } from "~/config/pricing";
import FlowDiagram from "~/resources/components/marketing/flow-diagram";
import routes from "~/routes/web";

namespace HomeFlows {
	export interface Props {
		t: Translate;
	}
}

/** Renders the band with its links to both kinds of flow. */
export default function HomeFlows(handle: Handle<HomeFlows.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<FeatureBand id="flows" layout="split" lean="media" mix={[viewReveal()]}>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.flows.badge")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t("landing.flows.title")}</LandingHeader.Title>
						<LandingHeader.Description>{t("landing.flows.description")}</LandingHeader.Description>
					</LandingHeader>
					<div mix={[hstack({ gap: 3 }), flexWrap()]}>
						<LinkButton
							href={routes.marketing.feature.href({ slug: "flows" })}
							prefetch="intent"
							color="neutral"
							variant="outline"
						>
							{t("landing.flows.link")}
							<ArrowRightIcon size={16} strokeWidth={1.5} aria-hidden="true" />
						</LinkButton>
						<LinkButton
							href={routes.browserFlows.href()}
							prefetch="intent"
							color="neutral"
							variant="ghost"
						>
							{t("landing.browserExamples.learnMore")}
						</LinkButton>
					</div>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<FlowDiagram
						labels={{
							name: t("landing.flows.diagram.name"),
							pause: t("landing.flows.diagram.pause"),
							schedule: t("landing.flows.diagram.schedule"),
							scheduleDetail: t("landing.flows.diagram.scheduleDetail", {
								minutes: FLOW_INTERVALS_SECONDS[0] / 60,
							}),
							steps: [
								t("landing.flows.diagram.signIn"),
								t("landing.flows.diagram.token"),
								t("landing.flows.diagram.call"),
								t("landing.flows.diagram.check"),
							],
							passed: t("landing.flows.diagram.passed"),
							alert: t("landing.flows.diagram.alert"),
						}}
					/>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
