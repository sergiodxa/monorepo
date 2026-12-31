/**
 * The questions readers ask before buying, split into two exclusive accordions that sit side by side
 * on a wide page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ChevronDownIcon } from "@sdxc/icons";
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

namespace Questions {
	export interface Props {
		questions: BookCopy["faq"];
	}
}

/**
 * Renders the band. Opening a question closes the one open beside it or above it.
 *
 * @param handle Runtime handle carrying each question with its answer.
 * @returns The render function producing the band.
 */
export default function Questions(handle: Handle<Questions.Props>) {
	return () => {
		let { questions } = handle.props;
		let half = Math.ceil(questions.length / 2);
		let columns = [questions.slice(0, half), questions.slice(half)];

		return (
			<FaqBand id="faq" ruled columns={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>Questions</LandingHeader.Eyebrow>
					<LandingHeader.Title>What readers ask first</LandingHeader.Title>
				</LandingHeader>
				<FaqBand.Questions>
					{columns.map((column) => (
						<Accordion>
							{column.map(([question, answer]) => (
								<Accordion.Item name="book-faq">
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
