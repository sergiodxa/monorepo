/**
 * How a feature is used, in three steps beside a second picture of it at work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { FeatureBand, LandingHeader, StepList } from "@sdxc/ui/landing";

import type { FeatureSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { FEATURE_STEP_VISUALS } from "~/resources/components/marketing/feature-scenes";
import { featureCopy } from "~/resources/components/marketing/page-copy";

/** Every feature page carries three steps, under these keys. */
const TRIPLE = ["one", "two", "three"] as const;

export namespace Steps {
	export interface Props {
		t: LandingTranslate;
		slug: FeatureSlug;
	}
}

/** Renders the steps as a timeline beside the feature's own scene. */
export default function Steps(handle: Handle<Steps.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let page = featureCopy(slug);

		return (
			<FeatureBand id="how-it-works" layout="split" lean="media">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.features.stepsEyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t(page("stepsTitle"))}</LandingHeader.Title>
					</LandingHeader>
					<StepList variant="timeline">
						{TRIPLE.map((item) => (
							<StepList.Item key={item}>
								<StepList.Title>{t(page(`steps.${item}.title`))}</StepList.Title>
								<StepList.Body>{t(page(`steps.${item}.description`))}</StepList.Body>
							</StepList.Item>
						))}
					</StepList>
				</FeatureBand.Copy>
				<FeatureBand.Media>{FEATURE_STEP_VISUALS[slug](t)}</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
