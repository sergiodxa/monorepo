/**
 * Renders the save status as a server does and checks that its edit time is written in one
 * fixed zone, so the markup matches what a browser in any zone writes while it hydrates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SaveStatus } from "./save-status.js";

const LABELS = {
	saving: "Saving…",
	saved: "Saved",
	failed: "Failed",
	retry: "Retry",
	edited: "Edited {time}",
};

afterEach(() => {
	vi.restoreAllMocks();
});

describe("SaveStatus", () => {
	test("writes an old edit time and its title in UTC whatever the runtime's zone", async () => {
		let Format = Intl.DateTimeFormat;
		vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function (locale, options) {
			return new Format(locale, { ...options, timeZone: options?.timeZone ?? "Asia/Tokyo" });
		} as typeof Intl.DateTimeFormat);
		let toLocaleString = vi.spyOn(Date.prototype, "toLocaleString");

		let html = await renderToString(
			<SaveStatus id="status" editedAt="2020-11-01T14:29:00Z" locale="en" labels={LABELS} />,
		);

		expect(html).toContain("Edited Nov 1, 2020, 2:29 PM");
		expect(toLocaleString).toHaveBeenCalledWith("en", { timeZone: "UTC" });
	});
});
