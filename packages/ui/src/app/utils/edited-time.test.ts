/**
 * Covers the edit time's text: relative while recent, then one date-and-time string that is
 * the same in every JavaScript engine and follows the zone it is given.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { formatEditedTime } from "./edited-time.js";

const DAY_MS = 86_400_000;
const EDITED = new Date("2026-11-01T14:29:00Z");
const LATER = new Date("2026-11-05T00:00:00Z");

describe("formatEditedTime", () => {
	test("reads relative until the decay age", () => {
		let now = new Date(EDITED.getTime() + 2 * 60_000);
		expect(formatEditedTime(EDITED, now, DAY_MS, "en")).toBe("2m ago");
	});

	test("joins an old date and its time with a comma and plain spaces", () => {
		expect(formatEditedTime(EDITED, LATER, DAY_MS, "en", "UTC")).toBe("Nov 1, 2026, 2:29 PM");
		expect(formatEditedTime(EDITED, LATER, DAY_MS, "fr", "UTC")).toBe("1 nov. 2026, 14:29");
	});

	test("writes the date and time in the given zone", () => {
		expect(formatEditedTime(EDITED, LATER, DAY_MS, "en", "Asia/Tokyo")).toBe(
			"Nov 1, 2026, 11:29 PM",
		);
	});
});

describe("engine differences", () => {
	test("writes one text where the engine would join with a word or a narrow space", () => {
		let descriptor = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, "format")!;
		Object.defineProperty(Intl.DateTimeFormat.prototype, "format", {
			configurable: true,
			get(this: Intl.DateTimeFormat) {
				let original = descriptor.get!.call(this) as (date: Date) => string;
				let { dateStyle, timeStyle } = this.resolvedOptions();
				return (date: Date) => {
					let text = original(date).replace(/ (?=[AP]M)/, "\u202f");
					return dateStyle && timeStyle ? text.replace(/, (?=\d+:)/, " at ") : text;
				};
			},
		});
		try {
			expect(formatEditedTime(EDITED, LATER, DAY_MS, "en", "UTC")).toBe("Nov 1, 2026, 2:29 PM");
		} finally {
			Object.defineProperty(Intl.DateTimeFormat.prototype, "format", descriptor);
		}
	});
});
