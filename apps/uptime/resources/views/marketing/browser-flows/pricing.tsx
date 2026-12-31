/**
 * What a browser run costs and how often one can run. The schedule figures are the ones the flow
 * form offers, so the page never advertises a cadence a flow cannot be saved with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { maxIs, mbs, mi } from "@sdxc/u/size";
import { text, textAlign } from "@sdxc/u/typography";
import { viewReveal } from "@sdxc/ui/animations";
import { LandingHeader, LandingSection, StatStrip } from "@sdxc/ui/landing";

import { DEFAULT_FLOW_INTERVAL_SECONDS, FLOW_INTERVALS_SECONDS } from "~/config/pricing";
import { browserFlowsPage } from "~/resources/content/browser-flows";

namespace BrowserFlowsPricing {
	export interface Props {
		t: Translate;
	}
}

/** Renders the figures over the note on how runs are billed. */
export default function BrowserFlowsPricing(handle: Handle<BrowserFlowsPricing.Props>) {
	return () => {
		let { t } = handle.props;
		let page = browserFlowsPage;
		let figures = [
			{ label: page.pricing.figureLabel, value: page.pricing.figure },
			{
				label: t("browserFlows.figures.fastest.label"),
				value: t("browserFlows.figures.fastest.value", {
					minutes: FLOW_INTERVALS_SECONDS[0] / 60,
				}),
			},
			{
				label: t("browserFlows.figures.default.label"),
				value: t("browserFlows.figures.default.value", {
					hours: DEFAULT_FLOW_INTERVAL_SECONDS / 3600,
				}),
			},
		];

		return (
			<LandingSection id="pricing" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{page.pricing.badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{page.pricing.title}</LandingHeader.Title>
					<LandingHeader.Description>{page.pricing.description}</LandingHeader.Description>
				</LandingHeader>
				<StatStrip size="display" variant="gap" align="center">
					{figures.map((figure) => (
						<StatStrip.Item key={figure.label}>
							<StatStrip.Figure>{figure.value}</StatStrip.Figure>
							<StatStrip.Label>{figure.label}</StatStrip.Label>
						</StatStrip.Item>
					))}
				</StatStrip>
				<p mix={[mbs(8), mi("auto"), maxIs("60ch"), text("sm"), textAlign("center")]}>
					{page.pricing.note}
				</p>
			</LandingSection>
		);
	};
}
