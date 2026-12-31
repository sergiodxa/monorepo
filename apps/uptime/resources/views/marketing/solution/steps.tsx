/**
 * How an audience or use case gets started, as numbered steps in a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { FeatureBand, LandingHeader, StepList } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

namespace SolutionSteps {
	export interface Labels {
		badge: string;
		title: string;
		description: string;
	}

	export interface Props {
		steps: MarketingContent.Step[];
		labels: SolutionSteps.Labels;
		/** The band's ground, which the page picks so that its bands alternate. */
		tone: "plain" | "tinted";
	}
}

/** Renders the steps under their heading. */
export default function SolutionSteps(handle: Handle<SolutionSteps.Props>) {
	return () => {
		let { labels, steps, tone } = handle.props;

		return (
			<FeatureBand id="how-it-works" layout="steps" tone={tone} mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{labels.badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{labels.title}</LandingHeader.Title>
					<LandingHeader.Description>{labels.description}</LandingHeader.Description>
				</LandingHeader>
				<FeatureBand.Body>
					{steps.map((step) => (
						<StepList.Item key={step.title}>
							<StepList.Title>{step.title}</StepList.Title>
							<StepList.Body>{step.description}</StepList.Body>
						</StepList.Item>
					))}
				</FeatureBand.Body>
			</FeatureBand>
		);
	};
}
