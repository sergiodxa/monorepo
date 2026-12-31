/**
 * The accordion as a billing FAQ where one answer shows at a time, with a disabled section, and as
 * independent sections that stay open together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { ChevronDownIcon } from "@sdxc/icons";
import { maxIs } from "@sdxc/u/size";

import { Accordion } from "./accordion.js";

/** The questions of a billing page, in the order it lists them. */
const QUESTIONS = [
	{
		question: "Can I change plans mid-cycle?",
		answer:
			"Yes. The new price is prorated to the day, so an upgrade is billed for the rest of the period and a downgrade lands as credit on the next invoice.",
	},
	{
		question: "What counts as a seat?",
		answer:
			"Anyone who signs in during the billing period. Invited members who never accept are free, and a member you remove stops counting the same day.",
	},
	{
		question: "Do you offer refunds?",
		answer: "Within thirty days of the charge, for any reason, back to the original card.",
	},
	{
		question: "Which payment methods work?",
		answer:
			"Every major card, plus SEPA direct debit in the EU. Annual plans over ten seats can pay by invoice with net-30 terms.",
	},
];

/** What one question of these stories shows; sharing a `name` makes opening one close the rest. */
interface QuestionProps {
	question: string;
	answer: string;
	name?: string;
	open?: boolean;
	disabled?: boolean;
}

/** One section, with the chevron the accordion turns as it opens. */
function Question(handle: Handle<QuestionProps>) {
	return () => (
		<Accordion.Item name={handle.props.name} open={handle.props.open}>
			<Accordion.Trigger aria-disabled={handle.props.disabled ? "true" : undefined}>
				{handle.props.question}
				<ChevronDownIcon data-slot="icon" aria-hidden="true" />
			</Accordion.Trigger>
			<Accordion.Content>
				<p>{handle.props.answer}</p>
			</Accordion.Content>
		</Accordion.Item>
	);
}

export default {
	oneAtATime: () => (
		<Accordion mix={maxIs("34rem")}>
			{QUESTIONS.map((item, index) => (
				<Question key={item.question} {...item} name="billing-faq" open={index === 0} />
			))}
			<Question
				question="Legacy metered pricing"
				answer="Closed to new accounts."
				name="billing-faq"
				disabled
			/>
		</Accordion>
	),
	severalOpen: () => (
		<Accordion mix={maxIs("34rem")}>
			{QUESTIONS.map((item, index) => (
				<Question key={item.question} {...item} open={index < 2} />
			))}
		</Accordion>
	),
} satisfies Stories;
