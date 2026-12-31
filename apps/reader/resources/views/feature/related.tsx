/**
 * Three other features at a feature page's foot, so a visitor reading one has somewhere to go
 * on to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { FeatureSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { FEATURE_SLUGS } from "~/config/marketing";
import FeatureCards from "~/resources/components/marketing/feature-cards";

/** How many other features the page offers at its foot, one row of cards. */
const RELATED_COUNT = 3;

export namespace Related {
	export interface Props {
		t: LandingTranslate;
		slug: FeatureSlug;
	}
}

/** Renders the features after this one in menu order, wrapping, so every page links onward. */
export default function Related(handle: Handle<Related.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let index = FEATURE_SLUGS.indexOf(slug);
		let related = Array.from(
			{ length: RELATED_COUNT },
			(_, offset) => FEATURE_SLUGS[(index + offset + 1) % FEATURE_SLUGS.length] ?? slug,
		);

		return (
			<LandingSection tone="tinted" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.features.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.features.relatedTitle")}</LandingHeader.Title>
				</LandingHeader>
				<FeatureCards t={t} slugs={related} />
			</LandingSection>
		);
	};
}
