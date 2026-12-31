/**
 * A comparison page's first screen: who we are compared with and why it matters, centered over the
 * part of the product the comparison turns on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { flexWrap, gap, inlineFlex, items, justify, vstack } from "@sdxc/u/layout";
import { is, maxIs, mi } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { AccentText, CheckList, CheckRow, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import AuthCta from "~/resources/components/marketing/auth-cta";
import ProductMockup, {
	COMPARISON_MOCKUPS,
} from "~/resources/components/marketing/product-mockups";

namespace ComparisonHero {
	export interface Props {
		slug: string;
		content: MarketingContent.ComparisonPage;
		isSignedIn: boolean;
		t: Translate;
	}
}

/** Renders the actions, linking to the costs when the page compares them. */
export default function ComparisonHero(handle: Handle<ComparisonHero.Props>) {
	return () => {
		let { content, isSignedIn, slug, t } = handle.props;
		let { badge, description, highlight, highlights, pricingScenarios, title } = content;

		return (
			<LandingHero tone="tinted" entrance>
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow variant="pill">{badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{title} <AccentText>{highlight}</AccentText>
					</LandingHeader.Title>
					<LandingHeader.Description>{description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<div mix={[vstack({ gap: 6, align: "center" })]}>
							<div mix={[inlineFlex(), flexWrap(), items("center"), justify("center"), gap(3)]}>
								<AuthCta
									isSignedIn={isSignedIn}
									startLabel={t("landing.header.nav.cta.out")}
									dashboardLabel={t("landing.header.nav.cta.in")}
									icon={<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />}
								/>
								{(pricingScenarios ?? []).length > 0 ? (
									<LinkButton href="#pricing" color="neutral" variant="outline" size="lg">
										{t("landing.comparison.costLink")}
									</LinkButton>
								) : null}
							</div>
							<CheckList orientation="horizontal" mix={[justify("center")]}>
								{highlights.map((item) => (
									<CheckRow key={item}>{item}</CheckRow>
								))}
							</CheckList>
						</div>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<div mix={[is("full"), maxIs("40rem"), mi("auto")]}>
						<ProductMockup area={COMPARISON_MOCKUPS[slug] ?? "dashboard"} t={t} />
					</div>
				</LandingHero.Media>
			</LandingHero>
		);
	};
}
