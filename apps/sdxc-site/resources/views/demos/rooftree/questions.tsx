/**
 * The questions people ask before moving a household to a new app, answered under Rooftree's
 * prices.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ChevronDownIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

/** Questions people ask before switching, split into the two accordion columns. */
const QUESTIONS = [
	[
		[
			"Does everyone need an account?",
			"Each person signs in once, with an email or a phone number. Children under 13 join through a parent and get a kid account with no email of its own.",
		],
		[
			"What happens to our lists if we stop paying?",
			"Nothing is deleted. You move back to the free plan, keep every list and rota, and meal plans become read-only until you renew.",
		],
		[
			"Can we use it without signal?",
			"Yes. Rooftree keeps the household's data on each device and syncs the changes when the connection returns. Two people editing the same item offline are merged by the latest tick.",
		],
	],
	[
		[
			"Is Rooftree really end-to-end encrypted?",
			"Lists, rotas, plans and calendar entries are encrypted on your devices with the household key. Our servers relay and store only ciphertext they cannot read.",
		],
		[
			"How do we move over from paper or another app?",
			"Paste any list and Rooftree splits it into rows, or import a calendar file. Most households are fully moved over within an evening.",
		],
		[
			"Do you offer a family discount?",
			"Plus is priced per household, not per person, so a family of six pays the same as a couple. Students and shared flats get the yearly plan at half price.",
		],
	],
] as const;

/**
 * The questions band: six answers as soft cards in two accordion columns whose items
 * share a name per column, so opening one question closes the one before it.
 *
 * @returns The render function producing the band.
 */
export function Questions() {
	return () => (
		<FaqBand id="faq" columns={2} mix={[raw({ "--ui-landing-faq-gap": "0.75rem" })]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Questions</LandingHeader.Eyebrow>
				<LandingHeader.Title>Before you switch</LandingHeader.Title>
			</LandingHeader>
			<FaqBand.Questions>
				{QUESTIONS.map((column, index) => (
					<Accordion
						key={index}
						mix={[
							raw({
								"--ui-neutral-border": "transparent",
								display: "flex",
								flexDirection: "column",
								gap: "var(--ui-landing-faq-gap)",
							}),
						]}
					>
						{column.map(([question, answer]) => (
							<Accordion.Item
								key={question}
								name={`rooftree-faq-${index}`}
								mix={[
									raw({
										paddingInline: "1.25rem",
										borderRadius: "1.25rem",
										backgroundColor: "var(--ui-surface-raised)",
										boxShadow: "var(--ui-shadow-surface)",
									}),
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
}
