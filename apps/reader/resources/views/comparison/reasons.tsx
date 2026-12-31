/**
 * The three reasons to switch from one other reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { ComparisonSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { comparisonCopy } from "~/resources/components/marketing/page-copy";

export namespace Reasons {
	export interface Props {
		t: LandingTranslate;
		slug: ComparisonSlug;
	}
}

/** Renders the reasons in the order the copy gives them. */
export default function Reasons(handle: Handle<Reasons.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let page = comparisonCopy(slug);

		return (
			<LandingSection mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.compare.reasonsEyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t(page("reasonsTitle"))}</LandingHeader.Title>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					{(["one", "two", "three"] as const).map((item) => (
						<Feature key={item}>
							<Feature.Title>{t(page(`reasons.${item}.title`))}</Feature.Title>
							<Feature.Description>{t(page(`reasons.${item}.description`))}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
