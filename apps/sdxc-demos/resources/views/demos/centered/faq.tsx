/**
 * What people ask before buying Centered's course, answered between the refund policy and the last
 * call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ChevronDownIcon } from "@sdxc/icons";
import { Accordion } from "@sdxc/ui";
import { FaqBand, LandingHeader } from "@sdxc/ui/landing";

import { FREE_LESSONS } from "~/resources/views/demos/centered/data";
import { renderNearView } from "~/resources/views/demos/near-view";

/** The questions, each with an answer of two or three sentences. */
const QUESTIONS = [
	[
		"Do I need my own wheel?",
		"For modules 2 onward, yes, or a studio membership with wheel time. Module 1 needs only clay and a table, so you can start before you commit to one. The first lesson covers what to look for in a used wheel.",
	],
	[
		"What clay should I buy?",
		"A mid-fire stoneware with fine grog, about 10 kg to start. Ines throws a red one in the videos, but any smooth stoneware behaves the same. Module 1 shows how to tell when a bag is too wet or too dry.",
	],
	[
		"What about a kiln?",
		"Most students fire at a local studio or community workshop for a small fee per shelf. The course never assumes you own a kiln, and the glazes it uses are ones studios commonly stock.",
	],
	[
		"How long does it take?",
		"Self-paced students who finish take a median of eleven weeks, practising three evenings a week. The cohort runs eight weeks and asks for about five hours of wheel time each week.",
	],
	[
		"Can I watch before paying?",
		`Yes. ${FREE_LESSONS} lessons are free with no account, one from almost every module, including the one at the top of this page.`,
	],
	[
		"Are the lessons captioned?",
		"Every lesson has captions written by a person, a full transcript you can search, and chapters. The transcript follows the video, so you can find the minute you need.",
	],
] as const;

/**
 * The questions band: the six questions in two columns of three, side by side from the
 * band's wide step and stacked in one list on a phone.
 *
 * @returns The render function producing the band.
 */
export function CourseFaq() {
	return () => (
		<FaqBand id="faq" columns={2} mix={[renderNearView(317, 474)]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Questions</LandingHeader.Eyebrow>
				<LandingHeader.Title>Before your first lump of clay</LandingHeader.Title>
			</LandingHeader>
			<FaqBand.Questions>
				{[QUESTIONS.slice(0, 3), QUESTIONS.slice(3)].map((column) => (
					<Accordion key={column[0]?.[0]}>
						{column.map(([question, answer]) => (
							<Accordion.Item key={question} name="course-faq">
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
