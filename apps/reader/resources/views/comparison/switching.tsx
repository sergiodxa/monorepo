/**
 * How a subscription list moves across from another reader, in three steps beside the file
 * that carries it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { FeatureBand, LandingHeader, StepList } from "@sdxc/ui/landing";

import type { ComparisonSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { DataScene } from "~/resources/components/marketing/scenes";

export namespace Switching {
	export interface Props {
		t: LandingTranslate;
		slug: ComparisonSlug;
	}
}

/** Renders the steps beside the scene of an exported list. */
export default function Switching(handle: Handle<Switching.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let competitor = t(`landing.nav.compare.${slug}`);

		return (
			<FeatureBand layout="split" lean="media">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t("landing.compare.switchEyebrow")}</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							{t("landing.compare.switchTitle", { competitor })}
						</LandingHeader.Title>
					</LandingHeader>
					<StepList variant="timeline">
						{(["export", "import", "read"] as const).map((step) => (
							<StepList.Item key={step}>
								<StepList.Title>
									{t(`landing.compare.switch.${step}.title`, { competitor })}
								</StepList.Title>
								<StepList.Body>{t(`landing.compare.switch.${step}.description`)}</StepList.Body>
							</StepList.Item>
						))}
					</StepList>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<DataScene t={t} framed={false} />
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
