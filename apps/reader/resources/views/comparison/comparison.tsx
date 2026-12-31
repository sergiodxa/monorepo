/**
 * The app against one other reader: an honest table, the reasons to switch, where the other
 * reader is the better choice, and how a subscription list moves across.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import type { ComparisonSlug } from "~/config/marketing";
import type { FaqSection as FaqSectionView } from "~/resources/components/marketing/faq-section";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import ClosingSection from "~/resources/components/marketing/closing-section";
import FaqSection from "~/resources/components/marketing/faq-section";
import Hero from "~/resources/views/comparison/hero";
import Others from "~/resources/views/comparison/others";
import Reasons from "~/resources/views/comparison/reasons";
import Switching from "~/resources/views/comparison/switching";
import ComparisonTable from "~/resources/views/comparison/table";
import Wins from "~/resources/views/comparison/wins";

export namespace ComparisonPage {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		slug: ComparisonSlug;
		/** Whether the visitor is signed in, which turns the sign-in into a way back to reading. */
		isSignedIn: boolean;
		/** The questions, which the page also publishes as structured data. */
		faqs: FaqSectionView.Item[];
	}
}

/** Renders the comparison, each section drawn by its own component. */
export default function ComparisonPage(handle: Handle<ComparisonPage.Props>) {
	return () => {
		let { faqs, intl, isSignedIn, slug, t } = handle.props;
		let competitor = t(`landing.nav.compare.${slug}`);

		return (
			<>
				<Hero t={t} intl={intl} slug={slug} isSignedIn={isSignedIn} />
				<ComparisonTable t={t} slug={slug} />
				<Reasons t={t} slug={slug} />
				<Wins t={t} slug={slug} />
				<Switching t={t} slug={slug} />
				<FaqSection
					t={t}
					title={t("landing.compare.faqTitle", { competitor })}
					name="compare-faq"
					items={faqs}
				/>
				<Others t={t} slug={slug} />
				<ClosingSection
					t={t}
					title={t("landing.compare.closing", { competitor })}
					action={t("landing.compare.cta")}
					isSignedIn={isSignedIn}
				/>
			</>
		);
	};
}
