/**
 * Questions shoppers asked about a print, one answered by the shop and a buyer with votes for
 * each answer, and one still waiting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Button } from "../components/button.js";

import { QuestionList } from "./question-list.js";

/** The questions on the product page, the newest without an answer yet. */
const QUESTIONS = [
	{
		id: "glass",
		question: "Does the oak frame come with glass or acrylic?",
		meta: "Asked by Lee · 3 days ago · 2 answers",
		answers: [
			{
				id: "shop",
				author: "The shop",
				badge: "Store",
				body: "Shatter-proof acrylic, so it ships safely and is light enough for a single nail.",
				when: "2 days ago",
				helpful: 14,
			},
			{
				id: "priya",
				author: "Priya",
				badge: "Verified buyer",
				body: "Acrylic, and you honestly can't tell from across the room.",
				when: "Yesterday",
				helpful: 3,
			},
		],
	},
	{
		id: "paper",
		question: "Is the paper matte or satin?",
		meta: "Asked by Sam · Today · No answers yet",
		answers: [],
	},
];

export default {
	aboutAPrint: () => (
		<div mix={css({ maxInlineSize: "34rem" })}>
			<QuestionList>
				{QUESTIONS.map((entry) => (
					<QuestionList.Question key={entry.id}>
						<QuestionList.Text>{entry.question}</QuestionList.Text>
						<QuestionList.Meta>{entry.meta}</QuestionList.Meta>
						{entry.answers.length === 0 ? null : (
							<QuestionList.Answers>
								{entry.answers.map((answer) => (
									<QuestionList.Answer key={answer.id}>
										<QuestionList.Body>{answer.body}</QuestionList.Body>
										<QuestionList.Byline>
											<QuestionList.Author>{answer.author}</QuestionList.Author>
											<QuestionList.Badge>{answer.badge}</QuestionList.Badge>
											<span>{answer.when}</span>
											<QuestionList.Helpful>
												<Button size="sm" variant="ghost" color="neutral">
													Helpful ({answer.helpful})
												</Button>
											</QuestionList.Helpful>
										</QuestionList.Byline>
									</QuestionList.Answer>
								))}
							</QuestionList.Answers>
						)}
					</QuestionList.Question>
				))}
			</QuestionList>
		</div>
	),
} satisfies Stories;
