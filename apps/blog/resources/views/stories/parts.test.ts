/**
 * Checks story reading times: counted at Wattpad's pace, in minutes under an hour and in hours and
 * minutes past it, so a whole story reads the way readers from Wattpad expect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { chapterCount, readingTime } from "~/resources/views/stories/parts";

describe("readingTime", () => {
	test("count at 190 words a minute", () => {
		expect(readingTime(190 * 45)).toBe("45 min");
		expect(readingTime(190 * 60)).toBe("1 h");
	});

	test("give a long story in hours and minutes", () => {
		expect(readingTime(460_873)).toBe("40 h 26 min");
	});

	test("never show less than a minute", () => {
		expect(readingTime(10)).toBe("1 min");
	});
});

describe("chapterCount", () => {
	test("name one chapter in the singular", () => {
		expect(chapterCount(1)).toBe("1 chapter");
		expect(chapterCount(48)).toBe("48 chapters");
	});
});
