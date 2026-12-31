/**
 * The band of Wakaba's landing with the questions people ask first, each open to read on its own.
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

import { copyOf, Mascot } from "~/resources/views/wakaba/parts";

/**
 * The questions band: two columns of disclosures on white cards, one open at a time per
 * column.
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
					<LandingHeader.Title>
						<span mix={[raw({ display: "inline-flex", alignItems: "center", gap: "0.75rem" })]}>
							{t.faq.title}
							<span mix={[raw({ flexShrink: "0", marginBlock: "-1rem" })]}>
								<Mascot pose="tengu-welcome" size="sm" tilt={6} />
							</span>
						</span>
					</LandingHeader.Title>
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
									name={`wakaba-faq-${index}`}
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
