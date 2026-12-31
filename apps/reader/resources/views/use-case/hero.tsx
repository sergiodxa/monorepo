/**
 * The opening of a page for one way of reading: the claim beside the queue such a reader wakes
 * up to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { LinkButton } from "@sdxc/ui";
import { AccentText, LandingHeader, LandingHero } from "@sdxc/ui/landing";

import type { UseCaseSlug } from "~/config/marketing";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { useCaseCopy } from "~/resources/components/marketing/page-copy";
import { QueueView, ReaderWindow } from "~/resources/components/marketing/reader-window";
import { USE_CASES } from "~/resources/components/marketing/use-cases";
import { SignIn } from "~/resources/layouts/marketing";
import routes from "~/routes/web";

export namespace Hero {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		slug: UseCaseSlug;
		/** Whether the visitor is signed in, which turns the sign-in into a way back to reading. */
		isSignedIn: boolean;
	}
}

/**
 * Renders the claim beside the queue. Somebody signed in is offered their own in place of the
 * sign-in.
 */
export default function Hero(handle: Handle<Hero.Props>) {
	return () => {
		let { intl, isSignedIn, slug, t } = handle.props;
		let page = useCaseCopy(slug);
		let content = USE_CASES[slug];

		return (
			<LandingHero layout="split" entrance>
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="mono">
						{t(`landing.nav.useCases.${slug}`)}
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
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<ReaderWindow t={t} title={t("nav.reading")} path="/reading" label={t(page("heroAlt"))}>
						<QueueView t={t} posts={content.posts} waiting={0} />
					</ReaderWindow>
				</LandingHero.Media>
			</LandingHero>
		);
	};
}
