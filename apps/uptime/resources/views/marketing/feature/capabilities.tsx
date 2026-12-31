/**
 * Everything a feature page says its feature does, as cards or, where the page asks for it, as a
 * plain list. The columns follow the count so that every row is full.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Icon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { FeatureSlug, MarketingContent } from "~/resources/content/marketing";

import InlineCode from "~/resources/components/inline-code";

namespace FeatureCapabilities {
	export interface Props {
		slug: FeatureSlug;
		content: MarketingContent.Page;
		t: Translate;
	}
}

/** Renders the grid under the feature's own heading. */
export default function FeatureCapabilities(handle: Handle<FeatureCapabilities.Props>) {
	return () => {
		let { content, slug, t } = handle.props;
		/**
		 * Four capabilities fill two rows of two and six fill two rows of three; any other count
		 * runs three across, where the grid widens the last row's cards to the full width.
		 */
		let featureColumns: 2 | 3 = content.features.length === 4 ? 2 : 3;
		let featureGrid = content.featureGrid ?? "cards";

		return (
			<LandingSection id="features" tone="tinted" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>
						{t("landing.marketingPage.everythingBadge")}
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{t(`landing.marketingPage.featureBands.${slug}.features`)}
					</LandingHeader.Title>
					<LandingHeader.Description>
						{t("landing.marketingPage.everythingDescription")}
					</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid columns={featureColumns} variant={featureGrid}>
					{content.features.map((feature) => (
						<Feature key={feature.title}>
							{feature.icon ? (
								<Feature.Icon tone="brand">
									<Icon name={feature.icon} size={20} strokeWidth={1.5} aria-hidden="true" />
								</Feature.Icon>
							) : null}
							<Feature.Title>{feature.title}</Feature.Title>
							<Feature.Description>
								<InlineCode text={feature.description} />
							</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
