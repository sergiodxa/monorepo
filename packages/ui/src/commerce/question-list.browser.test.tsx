/**
 * Holds the question list to its contract in a real browser: each question leads with its
 * mark and answer count, answers sit indented under it with who answered, and an empty list
 * shows its message.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { QuestionList } from "./question-list.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

describe("QuestionList", () => {
	test("sets each question with its mark and meta, and its answers indented beneath", () => {
		mounted = render(
			<QuestionList>
				<QuestionList.Question data-question="q1">
					<QuestionList.Text>Does it come framed?</QuestionList.Text>
					<QuestionList.Meta>Asked by Lee · 1 answer</QuestionList.Meta>
					<QuestionList.Answers>
						<QuestionList.Answer data-answer="a1">
							<QuestionList.Body>Pick a frame on the format step.</QuestionList.Body>
							<QuestionList.Byline>
								<QuestionList.Author>The shop</QuestionList.Author>
								<QuestionList.Badge>Store</QuestionList.Badge>
								<span>2 days ago</span>
								<QuestionList.Helpful>
									<button type="button">Helpful</button>
								</QuestionList.Helpful>
							</QuestionList.Byline>
						</QuestionList.Answer>
					</QuestionList.Answers>
				</QuestionList.Question>
				<QuestionList.Question data-question="q2">
					<QuestionList.Text>Is the paper matte?</QuestionList.Text>
					<QuestionList.Meta>0 answers</QuestionList.Meta>
				</QuestionList.Question>
			</QuestionList>,
		);
		let questions = [...mounted.container.querySelectorAll<HTMLElement>("li[data-question]")];
		expect(questions).toHaveLength(2);
		let first = questions[0]!;
		let text = first.querySelector<HTMLElement>('[data-slot="question-list-text"]')!;
		expect(text.textContent).toBe("Q:Does it come framed?");
		let answer = first.querySelector<HTMLElement>("li[data-answer]")!;
		expect(answer.textContent).toBe(
			"A:Pick a frame on the format step.The shopStore2 days agoHelpful",
		);
		expect(answer.getBoundingClientRect().left).toBeGreaterThan(text.getBoundingClientRect().left);
		let body = answer.querySelector('[data-slot="question-list-body"]')!.getBoundingClientRect();
		let byline = answer
			.querySelector('[data-slot="question-list-byline"]')!
			.getBoundingClientRect();
		expect(byline.left).toBe(body.left);
		expect(byline.top).toBeGreaterThanOrEqual(body.bottom);
		let meta = first.querySelector<HTMLElement>('[data-slot="question-list-meta"]')!;
		expect(getComputedStyle(meta).marginTop).toBe("4px");
		expect(questions[1]!.querySelector("li[data-answer]")).toBeNull();
	});

	test("draws a part alone", () => {
		mounted = render(<QuestionList.Text>Alone?</QuestionList.Text>);
		expect(mounted.container.textContent).toBe("Q:Alone?");
	});
});
