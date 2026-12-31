/**
 * The rest of the app at a glance, one card per feature with the pages that argue each in full
 * behind them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { FeatureSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import FeatureCards from "~/resources/components/marketing/feature-cards";

export namespace Features {
	export interface Props {
		t: LandingTranslate;
		/** The features shown, in order; the ones with a band of their own are left to it. */
		features: readonly FeatureSlug[];
	}
}

/** Renders the grid of features under its heading. */
export default function Features(handle: Handle<Features.Props>) {
	return () => {
		let { features, t } = handle.props;

		return (
			<LandingSection id="features" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.features.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.features.title")}</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.features.description")}</LandingHeader.Description>
				</LandingHeader>
				<FeatureCards t={t} slugs={features} />
			</LandingSection>
		);
	};
}
