/**
 * A comparison page's questions, in the single column its few answers fill.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import FaqAccordion from "~/resources/components/marketing/faq-accordion";

namespace ComparisonQuestions {
	export interface Props {
		faqs: MarketingContent.Faq[];
		t: Translate;
	}
}

/** Renders the questions as one accordion. */
export default function ComparisonQuestions(handle: Handle<ComparisonQuestions.Props>) {
	return () => {
		let { faqs, t } = handle.props;

		return (
			<FaqBand columns={1} mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.faq.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.faq.title")}</LandingHeader.Title>
				</LandingHeader>
				<FaqBand.Questions>
					<FaqAccordion items={faqs.map((faq) => ({ ...faq }))} />
				</FaqBand.Questions>
			</FaqBand>
		);
	};
}
