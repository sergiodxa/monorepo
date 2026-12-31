/**
 * The home page's first screen: the promise, the way in and what it costs, beside the dashboard a
 * team works in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { ArrowRightIcon } from "@sdxc/icons";
import { flexWrap, gap, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { AccentText, CheckList, CheckRow, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import AuthCta from "~/resources/components/marketing/auth-cta";
import ProductMockup from "~/resources/components/marketing/product-mockups";

namespace HomeHero {
	export interface Props {
		isSignedIn: boolean;
		intl: I18n;
	}
}

/** Renders the title with its accented words and both actions. */
export default function HomeHero(handle: Handle<HomeHero.Props>) {
	return () => {
		let { intl, isSignedIn } = handle.props;
		let { t } = intl;
		let assurances = [
			t("landing.hero.trustIndicators.freeToStart"),
			t("landing.hero.trustIndicators.payForAutomation"),
			t("landing.hero.trustIndicators.cancelAnytime"),
		];

		return (
			<LandingHero layout="split" tone="tinted" entrance>
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="pill">{t("landing.hero.pill")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						<Trans
							intl={intl}
							i18nKey="landing.hero.title"
							components={{ strong: <AccentText>{""}</AccentText> }}
						/>
					</LandingHeader.Title>
					<LandingHeader.Description>{t("landing.hero.description")}</LandingHeader.Description>
					<LandingHeader.Actions>
						<div mix={[vstack({ gap: 4, align: "start" }), is("full")]}>
							<div mix={[inlineFlex(), flexWrap(), items("center"), gap(3)]}>
								<AuthCta
									isSignedIn={isSignedIn}
									dashboardLabel={t("landing.hero.cta.in")}
									startLabel={t("landing.hero.cta.out")}
									icon={<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />}
								/>
								<LinkButton href="#pricing" color="neutral" variant="outline" size="lg">
									{t("landing.hero.cta.pricing")}
								</LinkButton>
							</div>
							<CheckList orientation="horizontal">
								{assurances.map((indicator) => (
									<CheckRow key={indicator}>{indicator}</CheckRow>
								))}
							</CheckList>
						</div>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<ProductMockup area="dashboard" t={t} />
				</LandingHero.Media>
			</LandingHero>
		);
	};
}
