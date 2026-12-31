/**
 * A landing's questions in two accordion columns, the longer half first. Each column keeps one
 * answer open at a time, so a visitor can read one from each side by side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { viewReveal } from "@sdxc/ui/animations";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import FaqAccordion from "~/resources/components/marketing/faq-accordion";

namespace QuestionsBand {
	export interface Props {
		badge: string;
		title: string;
		description: string;
		items: readonly MarketingContent.Faq[];
		/** The band's ground, which a page picks so that its bands alternate. */
		tone?: "plain" | "tinted";
	}
}

/** Renders the band, anchored at `#faq`; a single question fills one column. */
export default function QuestionsBand(handle: Handle<QuestionsBand.Props>) {
	return () => {
		let { badge, description, items, title, tone } = handle.props;
		let half = Math.ceil(items.length / 2);
		let first = items.slice(0, half);
		let second = items.slice(half);

		return (
			<FaqBand id="faq" columns={2} tone={tone} mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{title}</LandingHeader.Title>
					<LandingHeader.Description>{description}</LandingHeader.Description>
				</LandingHeader>
				<FaqBand.Questions>
					<FaqAccordion items={first} />
					{second.length > 0 ? <FaqAccordion items={second} /> : null}
				</FaqBand.Questions>
			</FaqBand>
		);
	};
}
