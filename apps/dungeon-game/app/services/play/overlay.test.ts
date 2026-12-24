/**
 * A speech is told apart from the next one by who says it and which line it is, so its window opens
 * once and stays put.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { isSameSpeech } from "./overlay";

test("a line is the same one while its person and its number are", () => {
	let speech = { person: "neighbor-1", line: 1 } as const;

	expect(isSameSpeech(speech, { ...speech })).toBe(true);
	expect(isSameSpeech(speech, { ...speech, line: 2 })).toBe(false);
	expect(isSameSpeech(speech, null)).toBe(false);
	expect(isSameSpeech(null, null)).toBe(true);
});
