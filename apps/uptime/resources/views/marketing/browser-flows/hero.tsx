/**
 * The browser flows page's first screen: a real browser running a person's steps, beside the run it
 * leaves behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { flexWrap, gap, inlineFlex, items } from "@sdxc/u/layout";
import { LinkButton } from "@sdxc/ui";
import { AccentText, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import { FREE_TRIAL_DAYS } from "~/config/pricing";
import AuthCta from "~/resources/components/marketing/auth-cta";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import { browserFlowsPage } from "~/resources/content/browser-flows";
import routes from "~/routes/web";

namespace BrowserFlowsHero {
	export interface Props {
		isSignedIn: boolean;
		t: Translate;
	}
}

/** Renders the way to the free check, or to the dashboard for a teammate. */
export default function BrowserFlowsHero(handle: Handle<BrowserFlowsHero.Props>) {
	return () => {
		let { isSignedIn, t } = handle.props;
		let page = browserFlowsPage;
		let tryLabel = t("landing.hero.cta.try", { days: FREE_TRIAL_DAYS });

		return (
			<LandingHero layout="split" tone="tinted" entrance>
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="pill">{t("browserFlows.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						{page.title} <AccentText>{page.highlight}</AccentText>
					</LandingHeader.Title>
					<LandingHeader.Description>{page.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<div mix={[inlineFlex(), flexWrap(), items("center"), gap(3)]}>
							{isSignedIn ? (
								<AuthCta
									isSignedIn
									startLabel={t("landing.header.nav.cta.out")}
									dashboardLabel={t("landing.header.nav.cta.in")}
									icon={<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />}
								/>
							) : (
								<LinkButton href={routes.trial.check.index.href()} color="brand" size="lg">
									{tryLabel}
									<ArrowRightIcon size={20} strokeWidth={1.5} aria-hidden="true" />
								</LinkButton>
							)}
							<LinkButton href="#pricing" color="neutral" variant="outline" size="lg">
								{t("landing.hero.cta.pricing")}
							</LinkButton>
						</div>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<ProductMockup area="flow" t={t} />
				</LandingHero.Media>
			</LandingHero>
		);
	};
}
