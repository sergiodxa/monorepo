/**
 * Browser tests for the new-password field: the rule shows until the password is long
 * enough, the reading follows the typing, a refusal clears once the person types again, and
 * a suggested password is readable until the form leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { NewPasswordField } from "~/resources/components/new-password-field";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** Mounts the field, optionally as it renders after a refusal. */
function mount(error: string | null = null, container?: HTMLElement) {
	result = render(
		<NewPasswordField
			label="New password"
			minLength={8}
			rule="Use at least 8 characters."
			strengthLabel="Password strength"
			strengths={{ weak: "Weak.", fair: "Fair.", strong: "Strong." }}
			identifiers={["jane.doe@example.com", "jane"]}
			showLabel="Show password"
			suggest={{
				offer: "Suggest a password",
				another: "Try another",
				copy: "Copy",
				copied: "Copied",
				keep: "Keep it safe.",
			}}
			error={error}
		/>,
		{ container },
	);
	return { container: result.container, input: result.container.querySelector("input")! };
}

/** The button with this text. */
function button(container: HTMLElement, label: string) {
	return [...container.querySelectorAll("button")].find((it) => it.textContent?.includes(label))!;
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

	test("suggests a readable password, and another one when asked", async () => {
		let { container, input } = mount("That password is too common.");

		await userEvent.click(button(container, "Suggest a password"));

		await expect.poll(() => reading(container)).toEqual(["Keep it safe.", 3]);
		expect(input.type).toBe("text");
		expect(input.value.split("-")).toHaveLength(5);
		expect(container.querySelector("[aria-label=Copy]")?.getAttribute("commandfor")).toBe(input.id);

		let first = input.value;
		await userEvent.click(button(container, "Try another"));
		expect(input.value).not.toBe(first);
		expect(input.value.split("-")).toHaveLength(5);
	});

	test("copies the suggestion and says so", async () => {
		let write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
		let { container, input } = mount();
		await userEvent.click(button(container, "Suggest a password"));
		await expect.poll(() => container.querySelector("[aria-label=Copy]")).not.toBeNull();

		await userEvent.click(container.querySelector("[aria-label=Copy]")!);

		await expect.poll(() => reading(container)).toEqual(["Copied", 3]);
		expect(write).toHaveBeenCalledWith(input.value);
		write.mockRestore();
	});

	test("hides the password again once the field is emptied", async () => {
		let { container, input } = mount();
		await userEvent.click(button(container, "Suggest a password"));
		await expect.poll(() => input.type).toBe("text");

		await userEvent.fill(input, "");

		await expect.poll(() => input.type).toBe("password");
		expect(button(container, "Suggest a password")).toBeDefined();
	});

	test("submits a suggestion from a password field, where managers look for it", async () => {
		let form = document.createElement("form");
		document.body.appendChild(form);
		let submitted: FormDataEntryValue[] = [];
		let { container, input } = mount(null, form);
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			submitted = [input.type, new FormData(form).get("password")!];
		});
		await userEvent.click(button(container, "Suggest a password"));
		await expect.poll(() => input.type).toBe("text");

		form.requestSubmit();

		expect(submitted).toEqual(["password", input.value]);
		form.remove();
	});
});
