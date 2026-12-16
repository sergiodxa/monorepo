/**
 * Tests of the refused-submission wording: one message per field however many rules it
 * broke, and a refusal no field accounts for still reaching the form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { explainIssues } from "~/app/http/view-models/form-issues";

describe("explainIssues", () => {
	test("says one thing per field, in the order the fields were refused", () => {
		let issues = explainIssues(
			[
				{ message: "Expected valid URL", path: ["logo"] },
				{ message: "Expected string", path: [{ key: "name" }] },
				{ message: "Expected at least 1 characters", path: ["name"] },
			],
			{ name: "Enter a name.", logo: "Enter an address." },
			"Try again.",
		);

		expect(issues).toEqual([
			{ message: "Enter an address.", path: ["logo"] },
			{ message: "Enter a name.", path: ["name"] },
		]);
	});

	test("keeps the submission refused when no visible field accounts for it", () => {
		let issues = explainIssues(
			[{ message: "Expected string", path: ["hidden"] }, { message: "Expected object" }],
			{ name: "Enter a name." },
			"Try again.",
		);

		expect(issues).toEqual([
			{ message: "Try again.", path: ["hidden"] },
			{ message: "Try again." },
		]);
	});
});
