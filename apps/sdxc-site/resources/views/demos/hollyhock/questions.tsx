/**
 * What people ask at Hollyhock's counter, answered before they walk over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ChevronDownIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/** Questions asked at the counter, split into the two accordion columns. */
const QUESTIONS = [
	[
		[
			"Do you have anything gluten-free?",
			"Yes: a buckwheat and millet loaf and a flourless chocolate cake, baked on their own day in their own tins. Our kitchen still uses wheat, so we can't promise it's free of traces.",
		],
		[
			"Can I order a birthday cake?",
			"Please do, three days ahead. Pick a flavour at the counter or on the phone, tell us the name to write, and collect it any day we're open.",
		],
		[
			"What time do things sell out?",
			"Croissants usually go by eleven and sourdough by two on Saturdays. Ordering for pickup is the only way to be sure.",
		],
	],
	[
		[
			"Do you take cards?",
			"Cards, phones and cash, all welcome. There's no minimum, so a single cookie on a card is fine.",
		],
		[
			"Can I bring my dog?",
			"Assistance dogs are welcome inside. Every other dog is welcome on the porch, where there's a water bowl and, on a good day, a broken biscuit.",
		],
		[
			"Is there somewhere to sit?",
			"Six tables inside and two on the porch, with free refills of filter coffee while you're sitting with us.",
		],
	],
] as const;

/**
 * The questions band: six answers in two accordion columns whose items share a name per
 * column, so opening one closes the one before it, with no script. One gap token spaces the
 * cards and the stacked columns alike, so a phone reads one even list.
 *
 * @returns The render function producing the band.
 */
export function Questions() {
	return () => (
		<FaqBand
			id="questions"
			mix={[raw({ "--ui-landing-faq-gap": "0.75rem" }), renderNearView(341, 503)]}
			tone="tinted"
			columns={2}
		>
			<LandingHeader>
				<LandingHeader.Eyebrow>Questions</LandingHeader.Eyebrow>
				<LandingHeader.Title>Asked at the counter</LandingHeader.Title>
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
								name={`hollyhock-faq-${index}`}
								mix={[
									raw({
										paddingInline: "1.25rem",
										borderRadius: "var(--ui-landing-card-radius-inner)",
										backgroundColor: "var(--ui-surface-raised, var(--ui-bg))",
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
