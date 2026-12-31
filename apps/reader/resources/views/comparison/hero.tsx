/**
 * The opening of a comparison: which reader the app is set against, and the ways to try it or
 * go straight to the table.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { LinkButton } from "@sdxc/ui";
import { AccentText, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import type { ComparisonSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { comparisonCopy } from "~/resources/components/marketing/page-copy";
import { SignIn } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

export namespace Hero {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		slug: ComparisonSlug;
		/** Whether the visitor is signed in, which turns the sign-in into a way back to reading. */
		isSignedIn: boolean;
	}
}

/** Renders the claim. Somebody signed in is offered their queue in place of the sign-in. */
export default function Hero(handle: Handle<Hero.Props>) {
	return () => {
		let { intl, isSignedIn, slug, t } = handle.props;
		let page = comparisonCopy(slug);
		let competitor = t(`landing.nav.compare.${slug}`);

		return (
			<LandingHero entrance>
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow variant="mono">
						{t("landing.compare.eyebrow", { competitor })}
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
							<SignIn label={t("landing.compare.cta")} />
						)}
						<LinkButton href="#table" variant="surface" size="lg">
							{t("landing.compare.tableLink")}
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHero.Header>
			</LandingHero>
		);
	};
}
