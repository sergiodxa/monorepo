/**
 * Why teams move to us from the product a page compares, as a plain list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Icon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

/**
 * Column count that fills every row of a grid of `count` cells: three when it divides
 * evenly, otherwise two, so a list of two or four never strands a cell on its last row.
 */
export function columnsFor(count: number): Feature.Columns {
	return count % 3 === 0 ? 3 : 2;
}

namespace ComparisonReasons {
	export interface Props {
		features: MarketingContent.Feature[];
		t: Translate;
	}
}

/** Renders the reasons in rows that are always full. */
export default function ComparisonReasons(handle: Handle<ComparisonReasons.Props>) {
	return () => {
		let { features, t } = handle.props;

		return (
			<LandingSection tone="tinted" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t("landing.comparison.switchBadge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.comparison.whyTeamsSwitchTitle")}</LandingHeader.Title>
				</LandingHeader>
				<Feature.Grid variant="list" columns={columnsFor(features.length)}>
					{features.map((feature) => (
						<Feature key={feature.title}>
							{feature.icon ? (
								<Feature.Icon tone="brand">
									<Icon name={feature.icon} size={20} strokeWidth={1.5} aria-hidden="true" />
								</Feature.Icon>
							) : null}
							<Feature.Title>{feature.title}</Feature.Title>
							<Feature.Description>{feature.description}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
