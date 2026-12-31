/**
 * The three facts behind a feature page's claim, said plainly under its opening.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { FeatureSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { featureCopy } from "~/resources/components/marketing/page-copy";

/** Every feature page carries three facts, under these keys. */
const TRIPLE = ["one", "two", "three"] as const;

export namespace Facts {
	export interface Props {
		t: LandingTranslate;
		slug: FeatureSlug;
	}
}

/** Renders the facts in the order the copy gives them. */
export default function Facts(handle: Handle<Facts.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let page = featureCopy(slug);

		return (
			<LandingSection ruled mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.features.factsEyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t(page("factsTitle"))}</LandingHeader.Title>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					{TRIPLE.map((item) => (
						<Feature key={item}>
							<Feature.Title>{t(page(`facts.${item}.title`))}</Feature.Title>
							<Feature.Description>{t(page(`facts.${item}.description`))}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
