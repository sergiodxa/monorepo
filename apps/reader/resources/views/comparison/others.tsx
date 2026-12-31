/**
 * The way on to the other comparisons, for a visitor weighing more than one reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { LinkButton } from "@sdxc/ui";
import { LandingSection } from "@sdxc/ui/landing";

import type { ComparisonSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { COMPARISON_SLUGS } from "~/config/marketing";
import routes from "~/routes/web";

export namespace Others {
	export interface Props {
		t: LandingTranslate;
		slug: ComparisonSlug;
	}
}

/** Renders a link per comparison, leaving out the one being read. */
export default function Others(handle: Handle<Others.Props>) {
	return () => {
		let { slug, t } = handle.props;

		return (
			<LandingSection spacing="compact">
				<div
					mix={[raw({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.75rem" })]}
				>
					<span mix={[raw({ color: "var(--ui-neutral-fg-muted)" })]}>
						{t("landing.compare.others")}
					</span>
					{COMPARISON_SLUGS.filter((other) => other !== slug).map((other) => (
						<LinkButton
							key={other}
							href={routes.marketing.comparison.href({ slug: other })}
							variant="surface"
							size="sm"
						>
							{t(`landing.nav.compare.${other}`)}
						</LinkButton>
					))}
				</div>
			</LandingSection>
		);
	};
}
