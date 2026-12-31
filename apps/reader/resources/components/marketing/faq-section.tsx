/**
 * The questions that close a public page's argument, in two columns whose answers open one at
 * a time. Every public page has one, over its own title and questions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { FaqColumn } from "~/resources/components/marketing/bands";

export namespace FaqSection {
	/** One question and its answer, already in the reader's language. */
	export interface Item {
		key: string;
		question: string;
		answer: string;
	}

	export interface Props {
		t: LandingTranslate;
		title: string;
		/** The accordion group's name, shared by both columns so one answer opens at a time. */
		name: string;
		items: Item[];
		/** A sentence under the title, for a page with somewhere else to send the reader. */
		children?: RemixNode;
	}
}

/** Renders the band, the first column holding the extra question of an odd set. */
export default function FaqSection(handle: Handle<FaqSection.Props>) {
	return () => {
		let { children, items, name, t, title } = handle.props;
		let half = Math.ceil(items.length / 2);

		return (
			<FaqBand id="faq" columns={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t("landing.faq.eyebrow")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{title}</LandingHeader.Title>
					{children && <LandingHeader.Description>{children}</LandingHeader.Description>}
				</LandingHeader>
				<FaqBand.Questions>
					{[items.slice(0, half), items.slice(half)].map((column, index) => (
						<FaqColumn key={index} name={name} items={column} />
					))}
				</FaqBand.Questions>
			</FaqBand>
		);
	};
}
