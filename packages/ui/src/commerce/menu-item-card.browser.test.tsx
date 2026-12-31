/**
 * Lays {@link MenuItemCard} out in a real browser: its text stacks tightly beside a taller
 * picture, and every card that can be added shows one round + at its end corner, over the
 * picture or on the card itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { MenuItemCard } from "./menu-item-card.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** A drink on the menu, with a picture when `pictured`. */
function Drink(handle: Handle<{ pictured?: boolean; unavailable?: boolean }>) {
	return () => (
		<MenuItemCard dialog="horchata" unavailable={handle.props.unavailable}>
			<MenuItemCard.Name>Horchata</MenuItemCard.Name>
			<MenuItemCard.Description>Rice and cinnamon.</MenuItemCard.Description>
			<MenuItemCard.Meta>
				<MenuItemCard.Price>$4.00</MenuItemCard.Price>
			</MenuItemCard.Meta>
			{handle.props.pictured ? <MenuItemCard.Media /> : null}
		</MenuItemCard>
	);
}

/** Mounts `node` in a 360px column and returns the card. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "360px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector<HTMLElement>('[data-slot="menu-item-card"]')!;
}

/** The boxes of every + the card shows. */
function marks(card: HTMLElement): DOMRect[] {
	return [...card.querySelectorAll('[data-slot="menu-item-card-add"]')]
		.map((mark) => mark.getBoundingClientRect())
		.filter((box) => box.width > 0);
}

/** The line clamp as the stylesheet states it for `element`. */
function statedClamp(element: Element): string | undefined {
	return document.adoptedStyleSheets
		.flatMap((sheet) => [...sheet.cssRules])
		.flatMap((rule) => (rule instanceof CSSLayerBlockRule ? [...rule.cssRules] : [rule]))
		.filter((rule) => rule instanceof CSSStyleRule)
		.find((rule) => element.matches(rule.selectorText) && rule.style.webkitLineClamp !== "")?.style
		.webkitLineClamp;
}

describe("MenuItemCard", () => {
	test("clamps a long description to two lines, in a form Safari keeps after hydration", () => {
		let card = mount(
			<MenuItemCard dialog="horchata">
				<MenuItemCard.Description>{"Rice and cinnamon. ".repeat(20)}</MenuItemCard.Description>
			</MenuItemCard>,
		);
		let description = card.querySelector('[data-slot="menu-item-card-description"]')!;
		let line = Number.parseFloat(getComputedStyle(description).lineHeight);

		expect(description.getBoundingClientRect().height).toBeCloseTo(line * 2, 0);
		expect(statedClamp(description)).toMatch(/^var\(/);
	});

	test("spaces its text the same with a picture as without one", () => {
		let gap = (card: HTMLElement) =>
			card.querySelector('[data-slot="menu-item-card-meta"]')!.getBoundingClientRect().top -
			card.querySelector('[data-slot="menu-item-card-name"]')!.getBoundingClientRect().bottom;
		let plain = gap(mount(<Drink />));
		mounted?.cleanup();
		document.body.replaceChildren();

		expect(gap(mount(<Drink pictured />))).toBeCloseTo(plain, 0);
	});

	test("fits the card to its picture", () => {
		let card = mount(<Drink pictured />);

		expect(card.getBoundingClientRect().height).toBe(104 + 2 * 16);
	});

	test.each([true, false])("shows one + at the end corner, pictured: %s", (pictured) => {
		let card = mount(<Drink pictured={pictured} />);
		let box = card.getBoundingClientRect();
		let shown = marks(card);

		expect(shown).toHaveLength(1);
		expect(box.right - shown[0]!.right).toBeCloseTo(10, 0);
		expect(shown[0]!.bottom).toBeLessThan(box.bottom);
		expect(shown[0]!.top).toBeGreaterThan(box.top);
	});

	test.each([true, false])("hides the + when unavailable, pictured: %s", (pictured) => {
		expect(marks(mount(<Drink pictured={pictured} unavailable />))).toHaveLength(0);
	});
});
