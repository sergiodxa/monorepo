/**
 * A feature page's opening: the claim, the way in and the plan it comes with, beside the
 * product window where the feature lives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { LinkButton } from "@sdxc/ui";
import { AccentText, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import type { FeatureSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { FEATURE_KEYS } from "~/config/marketing";
import { FEATURE_HEROES } from "~/resources/components/marketing/feature-scenes";
import { featureCopy } from "~/resources/components/marketing/page-copy";
import { SignIn } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

export namespace Hero {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		slug: FeatureSlug;
		/** Whether the visitor is signed in, which turns the sign-in into a way back to reading. */
		isSignedIn: boolean;
	}
}

/**
 * Renders the claim beside the feature's own window. Somebody signed in is offered their queue
 * in place of the sign-in.
 */
export default function Hero(handle: Handle<Hero.Props>) {
	return () => {
		let { intl, isSignedIn, slug, t } = handle.props;
		let page = featureCopy(slug);
		let key = FEATURE_KEYS[slug];

		return (
			<LandingHero layout="split" entrance>
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="mono">
						{t(`landing.nav.features.${key}`)}
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						<Trans
							intl={intl}
							i18nKey={page("title")}
							components={{ strong: <AccentText>{""}</AccentText> }}
						/>
					</LandingHeader.Title>
					<LandingHeader.Description>{t(page("description"))}</LandingHeader.Description>
					<LandingHeader.Actions>
						{isSignedIn ? (
							<LinkButton href={routes.reading.index.href()} size="lg">
								{t("landing.nav.open")}
							</LinkButton>
						) : (
							<SignIn label={t("landing.hero.cta")} />
						)}
						<LinkButton href={`${routes.home.href()}#plans`} variant="surface" size="lg">
							{t("landing.features.plansLink")}
						</LinkButton>
					</LandingHeader.Actions>
					<LandingHeader.Note>{t(page("plan"))}</LandingHeader.Note>
				</LandingHero.Header>
				<LandingHero.Media>{FEATURE_HEROES[slug](t)}</LandingHero.Media>
			</LandingHero>
		);
	};
}
