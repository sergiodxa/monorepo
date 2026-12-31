/**
 * How a browser flow is set up, beside a terminal that types one and reports its run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { FeatureBand, LandingHeader, StepList, TypedTerminal } from "@sdxc/ui/landing";

import { FLOW_INTERVALS_SECONDS } from "~/config/pricing";
import { browserFlowsPage } from "~/resources/content/browser-flows";

namespace BrowserFlowsSteps {
	export interface Props {
		t: Translate;
	}
}

/** Renders the steps as a timeline with the terminal beside them. */
export default function BrowserFlowsSteps(handle: Handle<BrowserFlowsSteps.Props>) {
	return () => {
		let { t } = handle.props;
		let page = browserFlowsPage;

		return (
			<FeatureBand id="how-it-works" layout="split" lean="media" tone="tinted" mix={[viewReveal()]}>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{page.steps.badge}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{page.steps.title}</LandingHeader.Title>
						<LandingHeader.Description>{page.steps.description}</LandingHeader.Description>
					</LandingHeader>
					<StepList variant="timeline">
						{page.steps.list.map((step) => (
							<StepList.Item key={step.title}>
								<StepList.Title>{step.title}</StepList.Title>
								<StepList.Body>{step.description}</StepList.Body>
							</StepList.Item>
						))}
					</StepList>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<TypedTerminal
						aria-label={page.steps.diagram.name}
						pauseLabel={t("landing.flows.diagram.pause")}
						lines={[
							...page.steps.diagram.code.map((text) => ({ kind: "input" as const, text })),
							{
								kind: "output",
								status: "ok",
								text: t("browserFlows.terminal.passed", {
									steps: page.steps.diagram.code.length,
									seconds: 2.1,
								}),
							},
							{
								kind: "output",
								status: "muted",
								text: t("browserFlows.terminal.nextRun", {
									minutes: FLOW_INTERVALS_SECONDS[0] / 60,
								}),
							},
						]}
					>
						<TypedTerminal.Title>{page.steps.diagram.file}</TypedTerminal.Title>
					</TypedTerminal>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
