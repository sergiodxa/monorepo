/**
 * Where the other product is the better pick, said on the same page that argues for ours.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { TriangleAlertIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import { columnsFor } from "~/resources/views/marketing/comparison/reasons";

namespace ComparisonHonestTake {
	export interface Props {
		competitor: string;
		caveats: MarketingContent.HonestTake[];
		t: Translate;
	}
}

/** Renders each caveat behind a warning sign. */
export default function ComparisonHonestTake(handle: Handle<ComparisonHonestTake.Props>) {
	return () => {
		let { caveats, competitor, t } = handle.props;

		return (
			<LandingSection mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t("landing.comparison.honestTake.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{t("landing.comparison.honestTake.title", { competitor })}
					</LandingHeader.Title>
					<LandingHeader.Description>
						{t("landing.comparison.honestTake.description", { competitor })}
					</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={columnsFor(caveats.length)}>
					{caveats.map((item) => (
						<Feature key={item.title}>
							<Feature.Icon>
								<TriangleAlertIcon
									size={20}
									strokeWidth={1.5}
									aria-hidden="true"
									mix={[fg("warning")]}
								/>
							</Feature.Icon>
							<Feature.Title>{item.title}</Feature.Title>
							<Feature.Description>{item.description}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
