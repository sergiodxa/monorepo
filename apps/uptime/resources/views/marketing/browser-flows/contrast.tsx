/**
 * When a flow over HTTP is enough and when it takes a browser, side by side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GlobeIcon, MousePointerClickIcon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { CheckList, CheckRow, Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { browserFlowsPage } from "~/resources/content/browser-flows";

/** Renders both kinds with what each can see. */
export default function BrowserFlowsContrast() {
	return () => {
		return (
			<LandingSection tone="tinted" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{browserFlowsPage.contrast.badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{browserFlowsPage.contrast.title}</LandingHeader.Title>
					<LandingHeader.Description>
						{browserFlowsPage.contrast.description}
					</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid columns={2}>
					{[
						{
							column: browserFlowsPage.contrast.http,
							icon: <GlobeIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
						},
						{
							column: browserFlowsPage.contrast.browser,
							icon: <MousePointerClickIcon size={24} strokeWidth={1.5} aria-hidden="true" />,
						},
					].map(({ column, icon }) => (
						<Feature key={column.title}>
							<Feature.Icon tone="brand">{icon}</Feature.Icon>
							<Feature.Title>{column.title}</Feature.Title>
							<Feature.Description>
								<CheckList>
									{column.points.map((point) => (
										<CheckRow key={point}>{point}</CheckRow>
									))}
								</CheckList>
							</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
