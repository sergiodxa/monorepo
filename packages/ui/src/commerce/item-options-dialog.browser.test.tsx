/**
 * Holds the item options dialog and its option groups to their contract in a real browser:
 * a menu card opens the dialog without script, a required group is radios and an optional one
 * checkboxes that stop at their limit, the add button reprices with every pick and the
 * quantity, and the dialog closes as its form posts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ItemOptionsDialog } from "./item-options-dialog.js";
import { MenuItemCard } from "./menu-item-card.js";
import { OptionGroup } from "./option-group.js";

import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Waits until a check passes, for an island that hydrates after mount. */
async function until(check: () => boolean, timeout = 2000): Promise<void> {
	let start = performance.now();
	while (!check()) {
		if (performance.now() - start > timeout) throw new Error("timed out");
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

/** Mounts a card and its dialog: a required tortilla, extras up to two, and a quantity. */
function mount(): { card: HTMLButtonElement; dialog: HTMLDialogElement; form: HTMLFormElement } {
	mounted = render(
		<div>
			<MenuItemCard dialog="item-tacos">
				<MenuItemCard.Name>Al pastor trio</MenuItemCard.Name>
				<MenuItemCard.Description>Pork and pineapple.</MenuItemCard.Description>
				<MenuItemCard.Meta>
					<MenuItemCard.Price>$11.50</MenuItemCard.Price>
				</MenuItemCard.Meta>
				<MenuItemCard.Media>
					<svg />
				</MenuItemCard.Media>
			</MenuItemCard>
			<ItemOptionsDialog
				id="item-tacos"
				action="/cart/add"
				base={1150}
				currency="USD"
				locale="en-US"
				fields={{ item: "al-pastor" }}
				closeLabel="Close"
			>
				<ItemOptionsDialog.Body>
					<ItemOptionsDialog.Media />
					<ItemOptionsDialog.Content>
						<ItemOptionsDialog.Header>
							<ItemOptionsDialog.Title>Al pastor trio</ItemOptionsDialog.Title>
						</ItemOptionsDialog.Header>
						<OptionGroup name="tortilla" required>
							<OptionGroup.Legend>
								<OptionGroup.Title>Tortilla</OptionGroup.Title>
								<OptionGroup.Required>Required</OptionGroup.Required>
							</OptionGroup.Legend>
							<OptionGroup.Choice value="corn" price={0}>
								Blue corn
							</OptionGroup.Choice>
							<OptionGroup.Choice value="flour" price={50}>
								Flour<OptionGroup.Cost>+$0.50</OptionGroup.Cost>
							</OptionGroup.Choice>
						</OptionGroup>
						<OptionGroup name="extras" max={2}>
							<OptionGroup.Legend>
								<OptionGroup.Title>Extras</OptionGroup.Title>
							</OptionGroup.Legend>
							<OptionGroup.Choice value="guac" price={150}>
								Guacamole
							</OptionGroup.Choice>
							<OptionGroup.Choice value="queso" price={100}>
								Queso
							</OptionGroup.Choice>
							<OptionGroup.Choice value="onions" price={50}>
								Onions
							</OptionGroup.Choice>
						</OptionGroup>
						<ItemOptionsDialog.Quantity>Quantity</ItemOptionsDialog.Quantity>
					</ItemOptionsDialog.Content>
				</ItemOptionsDialog.Body>
				<ItemOptionsDialog.Footer>
					<ItemOptionsDialog.Submit>
						Add <span data-options-qty="">1</span> to cart
						<ItemOptionsDialog.Total>$11.50</ItemOptionsDialog.Total>
					</ItemOptionsDialog.Submit>
				</ItemOptionsDialog.Footer>
			</ItemOptionsDialog>
		</div>,
	);
	let root = mounted.container;
	return {
		card: root.querySelector<HTMLButtonElement>('[data-slot="menu-item-card"]')!,
		dialog: root.querySelector("dialog")!,
		form: root.querySelector("form")!,
	};
}

/** Ticks an input by its value. */
function pick(form: HTMLFormElement, value: string) {
	form.querySelector<HTMLInputElement>(`input[value="${value}"]`)!.click();
}

describe("ItemOptionsDialog", () => {
	test("opens from its menu card without script", () => {
		let { card, dialog } = mount();
		expect(card.getAttribute("commandfor")).toBe("item-tacos");
		card.click();
		expect(dialog.open).toBe(true);
		expect(dialog.matches(":modal")).toBe(true);
	});

	test("draws a required group as radios and an optional one as checkboxes", () => {
		let { form } = mount();
		expect(form.querySelectorAll('input[name="tortilla"][type="radio"]')).toHaveLength(2);
		expect(form.querySelectorAll('input[name="extras"][type="checkbox"]')).toHaveLength(3);
		expect(form.querySelector('input[name="tortilla"]')!.hasAttribute("required")).toBe(true);
	});

	test("reprices with every pick and the quantity, and stops extras at their limit", async () => {
		let { card, form } = mount();
		card.click();
		let total = form.querySelector("[data-options-total]")!;
		pick(form, "flour");
		await until(() => total.textContent === "$12.00");
		pick(form, "guac");
		pick(form, "queso");
		await until(() => total.textContent === "$14.50");
		let onions = form.querySelector<HTMLInputElement>('input[value="onions"]')!;
		expect(onions.disabled).toBe(true);
		let qty = form.querySelector<HTMLInputElement>("input[data-options-qty-field]")!;
		qty.value = "2";
		qty.dispatchEvent(new Event("input", { bubbles: true }));
		await until(() => total.textContent === "$29.00");
		expect(form.querySelector("[data-options-qty]")!.textContent).toBe("2");
	});

	test("posts every pick and closes as its form submits", async () => {
		let { card, dialog, form } = mount();
		card.click();
		pick(form, "corn");
		pick(form, "guac");
		let data = new FormData(form);
		expect(data.get("item")).toBe("al-pastor");
		expect(data.get("tortilla")).toBe("corn");
		expect(data.getAll("extras")).toEqual(["guac"]);
		await until(() => form.querySelector("[data-options-total]")!.textContent === "$13.00");
		form.addEventListener("submit", (event) => event.preventDefault());
		form.requestSubmit();
		await until(() => !dialog.open);
	});

	test("names the dialog by its title and keeps the add button's words spaced, total at the end", () => {
		let { card, dialog } = mount();
		card.click();
		expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)!.textContent).toBe(
			"Al pastor trio",
		);
		let submit = dialog.querySelector<HTMLElement>('[data-slot="item-options-submit"]')!;
		let total = dialog.querySelector<HTMLElement>('[data-slot="item-options-total"]')!;
		expect(submit.innerText.replace(/\s+/g, " ").trim()).toBe("Add 1 to cart $11.50");
		expect(Math.round(total.getBoundingClientRect().right)).toBeGreaterThan(
			Math.round(submit.getBoundingClientRect().right) - 30,
		);
	});

	test("draws the title alone with the default id", () => {
		mounted = render(<ItemOptionsDialog.Title>Tacos</ItemOptionsDialog.Title>);
		expect(mounted.container.querySelector("#item-options-title")!.textContent).toBe("Tacos");
	});
});
