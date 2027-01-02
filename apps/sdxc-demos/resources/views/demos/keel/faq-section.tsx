/**
 * The questions a buyer still has after the prices, answered on Keel's page instead of in a sales
 * call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ChevronDownIcon } from "@sdxc/icons";
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

/** Each question and its two-to-three-sentence answer, split across the two columns. */
const QUESTIONS = [
	[
		[
			"How is Keel priced?",
			"Starter is free until you bill $10,000 a month through Keel. Growth adds 0.5% of billed revenue over that, and Scale is an annual contract with volume pricing.",
		],
		[
			"Do we need to replace our payment processor?",
			"No. Keel prices and invoices, then charges through the processor you already use. Your customers, cards and payouts stay where they are.",
		],
		[
			"What happens to an event that arrives late?",
			"It lands in the period its timestamp names. If that invoice has already gone out, Keel adds the difference to the next one as a dated adjustment.",
		],
	],
	[
		[
			"Can we migrate customers mid-contract?",
			"Yes. Keel prorates the old plan to the day and starts the new one on the switch date. The customer sees both on one invoice with a line for each.",
		],
		[
			"How long does an integration take?",
			"Most teams send their first events the day they sign up and invoice live customers within three weeks. The sandbox replays production traffic, so you test plans before anyone is billed.",
		],
		[
			"Where is our data stored?",
			"In the United States or the European Union, chosen per workspace. Events are encrypted at rest and kept for seven years to satisfy revenue audits.",
		],
	],
] as const;

/**
 * The questions band: six answers in two accordion columns, every item sharing one
 * name so opening a question closes the one before.
 *
 * @returns The render function producing the band.
 */
export function FaqSection() {
	return () => (
		<FaqBand id="faq" ruled columns={2}>
			<LandingHeader>
				<LandingHeader.Eyebrow>07 / FAQ</LandingHeader.Eyebrow>
				<LandingHeader.Title>Questions, answered</LandingHeader.Title>
				<LandingHeader.Description>
					What finance and engineering teams ask before they move billing to Keel.
				</LandingHeader.Description>
			</LandingHeader>
			<FaqBand.Questions>
				{QUESTIONS.map((column, index) => (
					<Accordion key={index}>
						{column.map(([question, answer]) => (
							<Accordion.Item key={question} name="keel-faq">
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
