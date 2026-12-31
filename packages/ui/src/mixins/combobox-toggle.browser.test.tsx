/**
 * Presses a ComboBox's button in a real browser: it opens the popup and closes it again, moves
 * focus to the field, keeps a half-typed draft, and asks for a `<datalist>` when that is the list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import * as combobox from "@remix-run/ui/combobox";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { ComboBox } from "../components/combobox.js";

import { comboboxFilter } from "./combobox-filter.js";
import { comboboxToggle } from "./combobox-toggle.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

/** Mounts `node` in the page and returns its host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** Mounts a fruit field with its popup and returns the parts a press involves. */
function mountFruit(disabled = false) {
	let host = mount(
		<combobox.Context name="fruit" disabled={disabled}>
			<ComboBox>
				<ComboBox.Group>
					<ComboBox.Input aria-label="Fruit" mix={comboboxFilter()} />
					<ComboBox.Button aria-label="Show fruits" mix={comboboxToggle()} />
				</ComboBox.Group>
				<combobox.PopoverContext>
					<div data-popup mix={combobox.popover()}>
						<div mix={combobox.list()}>
							{["Apple", "Apricot", "Banana"].map((fruit) => (
								<div key={fruit} mix={combobox.option({ label: fruit, value: fruit })}>
									{fruit}
								</div>
							))}
						</div>
					</div>
				</combobox.PopoverContext>
			</ComboBox>
		</combobox.Context>,
	);
	return {
		input: host.querySelector("input")!,
		button: host.querySelector("button")!,
		popup: host.querySelector<HTMLElement>("[data-popup]")!,
	};
}

describe("comboboxToggle", () => {
	test("opens the list with focus on the field, and closes it on the next press", async () => {
		let { input, button, popup } = mountFruit();
		expect(button.getAttribute("aria-expanded")).toBe("false");

		await userEvent.click(button);
		await vi.waitFor(() => expect(popup.checkVisibility()).toBe(true));
		expect(document.activeElement).toBe(input);
		expect(button.getAttribute("aria-expanded")).toBe("true");

		await userEvent.click(button);
		await vi.waitFor(() => expect(popup.checkVisibility()).toBe(false));
		expect(button.getAttribute("aria-expanded")).toBe("false");
	});

	test("opens from the keyboard, leaving the arrows to walk the list", async () => {
		let { input, button, popup } = mountFruit();
		button.focus();
		await userEvent.keyboard("{Enter}");
		await vi.waitFor(() => expect(popup.checkVisibility()).toBe(true));

		await userEvent.keyboard("{ArrowDown}{Enter}");
		await vi.waitFor(() => expect(input.value).toBe("Apple"));
	});

	test("keeps a half-typed draft", async () => {
		let { input, button } = mountFruit();
		await userEvent.type(input, "Ap");
		await userEvent.click(button);
		expect(input.value).toBe("Ap");
	});

	test("is off with the combobox's disabled", () => {
		expect(mountFruit(true).button.disabled).toBe(true);
	});

	test("asks the browser for the suggestions of a field with a datalist", async () => {
		let showPicker = vi
			.spyOn(HTMLInputElement.prototype, "showPicker")
			.mockImplementation(() => undefined);
		let host = mount(
			<ComboBox>
				<ComboBox.Group>
					<ComboBox.Input aria-label="Fruit" list="fruits" />
					<ComboBox.Button aria-label="Show fruits" mix={comboboxToggle()} />
				</ComboBox.Group>
				<datalist id="fruits">
					<option value="Apple" />
				</datalist>
			</ComboBox>,
		);

		await userEvent.click(host.querySelector("button")!);

		expect(showPicker).toHaveBeenCalledOnce();
		expect(document.activeElement).toBe(host.querySelector("input"));
	});
});
