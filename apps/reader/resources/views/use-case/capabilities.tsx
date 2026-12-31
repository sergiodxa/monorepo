/**
 * The three features that carry one way of reading, each linking to the page that argues it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { UseCaseSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { FEATURE_KEYS } from "~/config/marketing";
import { useCaseCopy } from "~/resources/components/marketing/page-copy";
import { USE_CASES } from "~/resources/components/marketing/use-cases";
import routes from "~/routes/web";

export namespace Capabilities {
	export interface Props {
		t: LandingTranslate;
		slug: UseCaseSlug;
	}
}

/** Renders the features in the order they matter to this reader. */
export default function Capabilities(handle: Handle<Capabilities.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let page = useCaseCopy(slug);
		let content = USE_CASES[slug];

		return (
			<LandingSection ruled mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.useCases.capabilitiesEyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t(page("capabilitiesTitle"))}</LandingHeader.Title>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					{content.features.map((feature) => {
						let key = FEATURE_KEYS[feature];
						let href = routes.marketing.feature.href({ slug: feature });
						return (
							<Feature key={feature} href={href}>
								<Feature.Title>{t(`landing.features.cards.${key}.title`)}</Feature.Title>
								<Feature.Description>
									{t(`landing.features.cards.${key}.description`)}
								</Feature.Description>
								<Feature.Action>
									<Feature.Link href={href} data-rmx-prefetch="intent">
										{t("landing.features.more")}
									</Feature.Link>
								</Feature.Action>
							</Feature>
						);
					})}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
