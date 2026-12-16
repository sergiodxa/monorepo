/**
 * Browser tests for the new-password field: the rule shows until the password is long
 * enough, the reading follows the typing, and a refusal clears once the person types again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { NewPasswordField } from "~/resources/components/new-password-field";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** Mounts the field, optionally as it renders after a refusal. */
function mount(error: string | null = null) {
	result = render(
		<NewPasswordField
			label="New password"
			minLength={8}
			rule="Use at least 8 characters."
			strengthLabel="Password strength"
			strengths={{ weak: "Weak.", fair: "Fair.", strong: "Strong." }}
			identifiers={["jane.doe@example.com", "jane"]}
			error={error}
		/>,
	);
	let container = result.container;
	return { container, input: container.querySelector("input")! };
}

/** What the line under the field says, and how full the meter is. */
function reading(container: HTMLElement) {
	return [
		container.querySelector("[role=status]")?.textContent,
		Number(container.querySelector("[role=meter]")?.getAttribute("aria-valuenow")),
	];
}

describe("NewPasswordField", () => {
	test("shows the rule until the password is long enough", async () => {
		let { container, input } = mount();
		expect(reading(container)).toEqual(["Use at least 8 characters.", 0]);

		await userEvent.fill(input, "short");

		await expect.poll(() => reading(container)).toEqual(["Use at least 8 characters.", 0]);
	});

	test.each([
		["password123", "Weak.", 1],
		["green tea 4 two", "Fair.", 2],
		["correct horse battery", "Strong.", 3],
		["jane.doe walks the dog", "Weak.", 1],
	])("reads %j while it is typed", async (password, label, value) => {
		let { container, input } = mount();

		await userEvent.fill(input, password);

		await expect.poll(() => reading(container)).toEqual([label, value]);
		expect(input.value).toBe(password);
	});

	test("shows why the last password was refused until the next one is typed", async () => {
		let { container, input } = mount("That password is too common.");
		expect(container.textContent).toContain("That password is too common.");
		expect(input.getAttribute("aria-invalid")).toBe("true");

		await userEvent.fill(input, "correct horse battery");

		await expect.poll(() => reading(container)).toEqual(["Strong.", 3]);
		expect(container.textContent).not.toContain("too common");
		expect(input.getAttribute("aria-invalid")).not.toBe("true");
	});
});
