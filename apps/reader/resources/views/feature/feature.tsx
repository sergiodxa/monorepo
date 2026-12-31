/**
 * One capability argued in full: the product window it lives in, the facts behind it, the
 * steps beside a second screen, other features to go on to, and its questions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import type { FeatureSlug } from "~/config/marketing";
import type { FaqSection as FaqSectionView } from "~/resources/components/marketing/faq-section";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import ClosingSection from "~/resources/components/marketing/closing-section";
import FaqSection from "~/resources/components/marketing/faq-section";
import { featureCopy } from "~/resources/components/marketing/page-copy";
import Facts from "~/resources/views/feature/facts";
import Hero from "~/resources/views/feature/hero";
import Related from "~/resources/views/feature/related";
import Steps from "~/resources/views/feature/steps";

export namespace FeaturePage {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		slug: FeatureSlug;
		/** Whether the visitor is signed in, which turns the sign-in into a way back to reading. */
		isSignedIn: boolean;
		/** The questions, which the page also publishes as structured data. */
		faqs: FaqSectionView.Item[];
	}
}

/** Renders the feature's page, each section drawn by its own component. */
export default function FeaturePage(handle: Handle<FeaturePage.Props>) {
	return () => {
		let { faqs, intl, isSignedIn, slug, t } = handle.props;
		let page = featureCopy(slug);

		return (
			<>
				<Hero t={t} intl={intl} slug={slug} isSignedIn={isSignedIn} />
				<Facts t={t} slug={slug} />
				<Steps t={t} slug={slug} />
				<Related t={t} slug={slug} />
				<FaqSection t={t} title={t(page("faqTitle"))} name="feature-faq" items={faqs} />
				<ClosingSection
					t={t}
					title={t(page("closing"))}
					action={t("landing.hero.cta")}
					isSignedIn={isSignedIn}
				/>
			</>
		);
	};
}
