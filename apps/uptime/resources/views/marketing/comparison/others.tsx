/**
 * The way from one comparison to the rest, for a visitor weighing several products.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { flexWrap, hstack, justify, vstack } from "@sdxc/u/layout";
import { text, textAlign } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { LandingSection } from "@sdxc/ui/landing";

import { comparisons } from "~/resources/content/marketing";
import routes from "~/routes/web";

namespace ComparisonOthers {
	export interface Props {
		slug: string;
		t: Translate;
	}
}

/** Renders a link to every comparison but the one on screen. */
export default function ComparisonOthers(handle: Handle<ComparisonOthers.Props>) {
	return () => {
		let { slug, t } = handle.props;
		/** Every other comparison, in the record's order, so a visitor can move between them. */
		let others = Object.values(comparisons)
			.filter((page) => page.slug !== slug)
			.map((page) => ({
				href: routes.marketing.comparison.href({ slug: page.slug }),
				label: page.competitor,
			}));

		return (
			<LandingSection spacing="compact" mix={[viewReveal()]}>
				<div mix={[vstack({ gap: 4, align: "center" })]}>
					<p mix={[text("sm"), textAlign("center")]}>{t("landing.comparison.othersTitle")}</p>
					<div mix={[hstack({ gap: 3 }), flexWrap(), justify("center")]}>
						{others.map((other) => (
							<LinkButton
								key={other.href}
								href={other.href}
								prefetch="intent"
								color="neutral"
								variant="surface"
							>
								{other.label}
							</LinkButton>
						))}
					</div>
				</div>
			</LandingSection>
		);
	};
}
