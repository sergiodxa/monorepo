/**
 * A grid of feature cards, each a small scene of the feature at work over what it does,
 * linking to the page that argues it in full.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Feature } from "@sdxc/ui/landing";

import type { FeatureSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { FEATURE_KEYS } from "~/config/marketing";
import { FEATURE_CARD_SCENES } from "~/resources/components/marketing/feature-scenes";
import routes from "~/routes/web";

export namespace FeatureCards {
	export interface Props {
		t: LandingTranslate;
		slugs: readonly FeatureSlug[];
	}
}

/** Renders one card per feature, in the order given. */
export default function FeatureCards(handle: Handle<FeatureCards.Props>) {
	return () => {
		let { slugs, t } = handle.props;

		return (
			<Feature.Grid columns={3}>
				{slugs.map((slug) => {
					let key = FEATURE_KEYS[slug];
					let href = routes.marketing.feature.href({ slug });
					let Scene = FEATURE_CARD_SCENES[slug];
					return (
						<Feature key={slug} href={href}>
							<Feature.Media>
								<Scene t={t} />
							</Feature.Media>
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
		);
	};
}
