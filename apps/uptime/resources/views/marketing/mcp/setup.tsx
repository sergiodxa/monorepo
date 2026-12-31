/**
 * How to connect an agent, from the token to the first question.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { FeatureBand, LandingHeader, StepList } from "@sdxc/ui/landing";

/** The connection steps, each a `mcp.setup.stepTitles.*` title over its `mcp.setup.steps.*` line. */
const SETUP_STEPS = ["token", "scopes", "configure", "ask"] as const;

namespace McpSetup {
	export interface Props {
		t: Translate;
	}
}

/** Renders the steps in a row. */
export default function McpSetup(handle: Handle<McpSetup.Props>) {
	return () => {
		let { t } = handle.props;

		return (
			<FeatureBand id="setup" layout="steps" tone="tinted" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("mcp.setup.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("mcp.setup.heading")}</LandingHeader.Title>
					<LandingHeader.Description>{t("mcp.setup.lead")}</LandingHeader.Description>
				</LandingHeader>
				<FeatureBand.Body>
					{SETUP_STEPS.map((step) => (
						<StepList.Item key={step}>
							<StepList.Title>{t(`mcp.setup.stepTitles.${step}`)}</StepList.Title>
							<StepList.Body>{t(`mcp.setup.steps.${step}`)}</StepList.Body>
						</StepList.Item>
					))}
				</FeatureBand.Body>
			</FeatureBand>
		);
	};
}
