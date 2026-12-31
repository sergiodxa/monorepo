/**
 * The one feature that matters most to a way of reading, argued beside a picture of it at
 * work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import type { UseCaseSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { Checks } from "~/resources/components/marketing/bands";
import { useCaseCopy } from "~/resources/components/marketing/page-copy";
import { USE_CASES } from "~/resources/components/marketing/use-cases";

export namespace Spotlight {
	export interface Props {
		t: LandingTranslate;
		slug: UseCaseSlug;
	}
}

/** Renders the argument beside the feature's scene. */
export default function Spotlight(handle: Handle<Spotlight.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let page = useCaseCopy(slug);
		let content = USE_CASES[slug];

		return (
			<FeatureBand layout="split" lean="media" tone="tinted">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t(page("spotlight.eyebrow"))}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t(page("spotlight.title"))}</LandingHeader.Title>
						<LandingHeader.Description>
							{t(page("spotlight.description"))}
						</LandingHeader.Description>
					</LandingHeader>
					<Checks
						items={(["one", "two", "three"] as const).map((item) =>
							t(page(`spotlight.checks.${item}`)),
						)}
					/>
				</FeatureBand.Copy>
				<FeatureBand.Media>{content.spotlight(t)}</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
