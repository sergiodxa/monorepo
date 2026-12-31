/**
 * The home a visitor lands on, as the order its sections are read in: the product at work,
 * each claim with the app doing it, what it costs, and the questions left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";

import type { FaqSection as FaqSectionView } from "~/resources/components/marketing/faq-section";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { HOME_FEATURE_SLUGS } from "~/config/marketing";
import ClosingSection from "~/resources/components/marketing/closing-section";
import FaqSection from "~/resources/components/marketing/faq-section";
import Features from "~/resources/views/home/features";
import Figures from "~/resources/views/home/figures";
import Filters from "~/resources/views/home/filters";
import Freshness from "~/resources/views/home/freshness";
import Hero from "~/resources/views/home/hero";
import Plans from "~/resources/views/home/plans";
import Privacy from "~/resources/views/home/privacy";
import UseCases from "~/resources/views/home/use-cases";
import routes from "~/routes/web";

export namespace Home {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		locale: string;
		/** The questions, which the page also publishes as structured data. */
		faqs: FaqSectionView.Item[];
	}
}

/** Renders the sections, each drawn by its own component. */
export default function Home(handle: Handle<Home.Props>) {
	return () => {
		let { faqs, intl, locale, t } = handle.props;

		return (
			<>
				<Hero t={t} intl={intl} />
				<Figures t={t} locale={locale} />
				<Freshness t={t} intl={intl} />
				<Filters t={t} intl={intl} />
				<Features t={t} features={HOME_FEATURE_SLUGS} />
				<Privacy t={t} />
				<Plans t={t} locale={locale} />
				<UseCases t={t} />
				<FaqSection t={t} title={t("landing.faq.title")} name="reader-faq" items={faqs}>
					<Trans
						intl={intl}
						i18nKey="landing.faq.more"
						components={{ link: <a href={routes.docs.index.href()}>{""}</a> }}
					/>
				</FaqSection>
				<ClosingSection t={t} title={t("landing.closing.title")} action={t("landing.hero.cta")} />
			</>
		);
	};
}
