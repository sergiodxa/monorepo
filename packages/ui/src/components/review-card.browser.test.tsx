/**
 * Holds the review card to its contract in a real browser: a review lays out its stars, title,
 * words and a footer with the helpful slot pushed to the end, and leaves out what it lacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ReviewCard } from "./review-card.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

describe("ReviewCard", () => {
	test("lays out the stars, title, words and a footer with the helpful slot at the end", () => {
		mounted = render(
			<div style={{ inlineSize: "40rem" }}>
				<ReviewCard>
					<ReviewCard.Header>
						<ReviewCard.Rating value={5} />
						<ReviewCard.Title>Better in person</ReviewCard.Title>
					</ReviewCard.Header>
					<ReviewCard.Body>
						<p>The paper is heavy and the colours are rich.</p>
					</ReviewCard.Body>
					<ReviewCard.Footer>
						<ReviewCard.Author>Maya R.</ReviewCard.Author>
						<ReviewCard.Date>2 weeks ago</ReviewCard.Date>
						<ReviewCard.Verified>Verified buyer</ReviewCard.Verified>
						<ReviewCard.Meta>50×70 · Oak frame</ReviewCard.Meta>
						<ReviewCard.Helpful>
							<button type="button">Helpful (3)</button>
						</ReviewCard.Helpful>
					</ReviewCard.Footer>
				</ReviewCard>
			</div>,
		);
		let card = mounted.container.querySelector<HTMLElement>('[data-slot="review-card"]')!;
		expect(card.tagName).toBe("ARTICLE");
		expect(card.querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("5 out of 5 stars");
		expect(card.querySelector('[data-slot="review-card-title"]')!.textContent).toBe(
			"Better in person",
		);
		let footer = card.querySelector<HTMLElement>('[data-slot="review-card-footer"]')!;
		expect(footer.textContent).toBe("Maya R.2 weeks agoVerified buyer50×70 · Oak frameHelpful (3)");
		let helpful = footer.querySelector<HTMLElement>('[data-slot="review-card-helpful"]')!;
		expect(Math.round(helpful.getBoundingClientRect().right)).toBe(
			Math.round(footer.getBoundingClientRect().right),
		);
	});

	test("draws only the parts it is given, with no empty wrapper", () => {
		mounted = render(
			<ReviewCard>
				<ReviewCard.Rating value={3} />
				<ReviewCard.Body>Fine.</ReviewCard.Body>
				<ReviewCard.Footer>
					<ReviewCard.Author>Sam</ReviewCard.Author>
				</ReviewCard.Footer>
			</ReviewCard>,
		);
		let card = mounted.container.querySelector<HTMLElement>('[data-slot="review-card"]')!;
		expect(card.querySelector('[data-slot="review-card-title"]')).toBeNull();
		expect(card.querySelector('[data-slot="review-card-verified"]')).toBeNull();
		expect(card.querySelector('[data-slot="review-card-helpful"]')).toBeNull();
		expect(card.querySelector('[data-slot="review-card-header"]')).toBeNull();
		expect(card.children).toHaveLength(3);
	});
});
