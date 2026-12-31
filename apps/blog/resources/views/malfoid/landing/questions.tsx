/**
 * The band of Malfoid's landing with the questions people ask first, each open to read on its
 * own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ChevronDownIcon } from "@sdxc/icons";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { pi } from "@sdxc/u/size";
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/landing/band";

/**
 * The questions band: two columns of disclosures on ivory cards, one open at a time per column.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Questions(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		let half = Math.ceil(t.faq.questions.length / 2);
		let columns = [t.faq.questions.slice(0, half), t.faq.questions.slice(half)];
		return (
			<FaqBand id="faq" columns={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.faq.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.faq.title}</LandingHeader.Title>
				</LandingHeader>
				<FaqBand.Questions>
					{columns.map((column, index) => (
						<Accordion
							key={index}
							mix={[
								vstack({ gap: 3, align: "stretch" }),
								raw({ borderBlockStartWidth: "0" }),
								index > 0
									? raw({
											paddingBlockStart: "0.75rem",
											"@container ui-landing-faq (min-width: 64rem)": { paddingBlockStart: "0" },
										})
									: [],
							]}
						>
							{column.map(([question, answer]) => (
								<Accordion.Item
									key={question}
									name={`malfoid-faq-${index}`}
									mix={[pi(5), rounded("xl"), raw({ backgroundColor: "var(--app-card)" })]}
								>
									<Accordion.Trigger>
										{question}
										<ChevronDownIcon data-slot="icon" aria-hidden="true" />
									</Accordion.Trigger>
									<Accordion.Content>
										<p>{answer}</p>
									</Accordion.Content>
								</Accordion.Item>
							))}
						</Accordion>
					))}
				</FaqBand.Questions>
			</FaqBand>
		);
	};
}
