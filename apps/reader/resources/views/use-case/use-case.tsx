/**
 * The page for one way of reading: the queue somebody reading that way wakes up to, the
 * features that carry it, the one that matters most to them, and their questions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import type { UseCaseSlug } from "~/config/marketing";
import type { FaqSection as FaqSectionView } from "~/resources/components/marketing/faq-section";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import ClosingSection from "~/resources/components/marketing/closing-section";
import FaqSection from "~/resources/components/marketing/faq-section";
import { useCaseCopy } from "~/resources/components/marketing/page-copy";
import Capabilities from "~/resources/views/use-case/capabilities";
import Hero from "~/resources/views/use-case/hero";
import Spotlight from "~/resources/views/use-case/spotlight";

export namespace UseCasePage {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		slug: UseCaseSlug;
		/** Whether the visitor is signed in, which turns the sign-in into a way back to reading. */
		isSignedIn: boolean;
		/** The questions, which the page also publishes as structured data. */
		faqs: FaqSectionView.Item[];
	}
}

/** Renders the page for this way of reading, each section drawn by its own component. */
export default function UseCasePage(handle: Handle<UseCasePage.Props>) {
	return () => {
		let { faqs, intl, isSignedIn, slug, t } = handle.props;
		let page = useCaseCopy(slug);

		return (
			<>
				<Hero t={t} intl={intl} slug={slug} isSignedIn={isSignedIn} />
				<Capabilities t={t} slug={slug} />
				<Spotlight t={t} slug={slug} />
				<FaqSection t={t} title={t(page("faqTitle"))} name="use-case-faq" items={faqs} />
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
