/**
 * Tests that a shared quote is found only inside its own paragraph, printed with the
 * chapter's characters, and refused when it is not there or its length does not suit a card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { findQuote } from "~/app/services/stories/quote";

describe("findQuote", () => {
	test("prints a quote with the block's own curly quotes and emphasis dropped", () => {
		let markdown = "\u201CI *believe* you mentioned that to the boy,\u201D Narcissa said.";
		expect(findQuote(markdown, '"I believe you mentioned that')).toBe(
			"\u201CI believe you mentioned that",
		);
	});

	test("matches across a different run of spaces and letter case", () => {
		expect(findQuote("Malfoys did not become emotional.", "malfoys  did not\nbecome")).toBe(
			"Malfoys did not become",
		);
	});

	test("refuses words the block does not contain", () => {
		expect(findQuote("Malfoys did not become emotional.", "Malfoys always cry on trains")).toBe(
			null,
		);
	});

	test("refuses a quote that runs from one paragraph into the next", () => {
		expect(findQuote("She ignored it.\n\nShe stepped out.", "ignored it. She stepped")).toBe(null);
	});

	test("refuses a quote too short or too long for a card", () => {
		let long = "word ".repeat(80).trim();
		expect(findQuote("She ignored it.", "ignored")).toBe(null);
		expect(findQuote(long, long)).toBe(null);
	});
});
