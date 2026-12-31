/**
 * Where the other reader is the better choice, said on the page that argues against it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { TriangleAlertIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { ComparisonSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { comparisonCopy } from "~/resources/components/marketing/page-copy";

export namespace Wins {
	export interface Props {
		t: LandingTranslate;
		slug: ComparisonSlug;
	}
}

/** Renders each of its advantages under a caution mark. */
export default function Wins(handle: Handle<Wins.Props>) {
	return () => {
		let { slug, t } = handle.props;
		let page = comparisonCopy(slug);
		let competitor = t(`landing.nav.compare.${slug}`);

		return (
			<LandingSection tone="tinted" inset mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.compare.winsEyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{t("landing.compare.winsTitle", { competitor })}
					</LandingHeader.Title>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					{(["one", "two", "three"] as const).map((item) => (
						<Feature key={item}>
							<Feature.Icon>
								<span mix={[raw({ display: "inline-flex", color: "var(--ui-warning-fg)" })]}>
									<TriangleAlertIcon size={20} strokeWidth={1.5} aria-hidden="true" />
								</span>
							</Feature.Icon>
							<Feature.Title>{t(page(`wins.${item}.title`))}</Feature.Title>
							<Feature.Description>{t(page(`wins.${item}.description`))}</Feature.Description>
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
