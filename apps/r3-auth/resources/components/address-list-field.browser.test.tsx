/**
 * Browser tests for the address list: rows are added and removed with focus following the
 * change, what was typed stays with its row, and the form posts every address under one name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { AddressListField } from "~/resources/components/address-list-field";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** Mounts the field inside a form, starting with `values`. */
function mount(values: string[], errors: Array<string | null> = []) {
	result = render(
		<form>
			<AddressListField
				name="redirectUri"
				label="Redirect URIs"
				itemLabel="Redirect URI"
				placeholder="https://example.com/callback"
				help="Add one for each place the app runs."
				addLabel="Add another"
				removeLabel="Remove"
				values={values}
				errors={errors}
				focusIndex={null}
			/>
		</form>,
	);
	return result.container;
}

/** The inputs in order. */
function inputs(container: HTMLElement): HTMLInputElement[] {
	return [...container.querySelectorAll<HTMLInputElement>("input")];
}

/** The addresses the form would post. */
function posted(container: HTMLElement): FormDataEntryValue[] {
	return new FormData(container.querySelector("form")!).getAll("redirectUri");
}

/** Clicks the button with this accessible name or text and lets the list re-render. */
async function press(container: HTMLElement, name: string) {
	let button = [...container.querySelectorAll("button")].find(
		(candidate) => (candidate.getAttribute("aria-label") ?? candidate.textContent) === name,
	);
	if (!button) throw new Error(`No button named ${name}`);
	await result!.act(() => button.click());
}

describe("AddressListField", () => {
	test("starts with one blank, required input and nothing to remove", () => {
		let container = mount([]);

		expect(inputs(container)).toHaveLength(1);
		expect(inputs(container)[0]?.required).toBe(true);
		expect(container.querySelectorAll("button")).toHaveLength(1);
	});

	test("adds a row, focuses it, and posts every address", async () => {
		let container = mount(["https://example.com/cb"]);
		await press(container, "Add another");

		let [, added] = inputs(container);
		await expect.poll(() => document.activeElement).toBe(added);
		added!.value = "http://localhost:3000/cb";

		expect(added?.getAttribute("aria-label")).toBe("Redirect URI 2");
		expect(posted(container)).toEqual(["https://example.com/cb", "http://localhost:3000/cb"]);
	});

	test("removes the chosen row, keeping what was typed in the others", async () => {
		let container = mount(["https://a.example.com/cb", "https://b.example.com/cb", ""]);
		inputs(container)[2]!.value = "http://localhost:3000/cb";

		await press(container, "Remove Redirect URI 2");

		expect(posted(container)).toEqual(["https://a.example.com/cb", "http://localhost:3000/cb"]);
		await expect.poll(() => document.activeElement).toBe(inputs(container)[1]);
	});

	test("describes only the refused address with its message", () => {
		let container = mount(
			["https://a.example.com/cb", "localhost"],
			[null, "Enter a full address."],
		);
		let [accepted, refused] = inputs(container);

		expect(accepted?.getAttribute("aria-invalid")).toBeNull();
		expect(refused?.getAttribute("aria-invalid")).toBe("true");
		let message = document.getElementById(refused!.getAttribute("aria-describedby")!);
		expect(message?.textContent).toContain("Enter a full address.");
	});
});
