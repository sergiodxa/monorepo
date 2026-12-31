/**
 * The band of Encore's landing with the questions a group asks first, each open to read on its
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
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import { copyOf } from "~/resources/views/encore/parts";

/**
 * The questions band: two columns of disclosures on cards, each opening on its own, so a
 * phone reader who sees one list can keep several answers open at once.
 *
 * @returns The render function producing the band.
 */
export function Questions(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<FaqBand id="faq" columns={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.faq.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.faq.title}</LandingHeader.Title>
				</LandingHeader>
				<FaqBand.Questions>
					{t.faq.columns.map((column, index) => (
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
									mix={[
										raw({ paddingInline: "1.25rem", backgroundColor: "var(--app-card)" }),
										rounded("xl"),
									]}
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
