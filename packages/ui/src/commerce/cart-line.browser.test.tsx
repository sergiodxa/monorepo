/**
 * Holds the cart line to its contract in a real browser: the picture and action take their
 * own columns centred on the text parts, which stack in the order written, and a missing
 * picture or action leaves no column behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { CartLine } from "./cart-line.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts one line 360px wide and returns it. */
function mount(line: RemixNode): HTMLElement {
	mounted = render(<ul style={{ inlineSize: "360px", margin: "0", padding: "0" }}>{line}</ul>);
	return mounted.container.querySelector<HTMLElement>('[data-slot="cart-line"]')!;
}

/** A part of the line by its `data-slot`. */
function part(line: HTMLElement, slot: string): HTMLElement {
	return line.querySelector<HTMLElement>(`[data-slot="cart-line-${slot}"]`)!;
}

describe("CartLine", () => {
	test("sets the picture before and the action after the text, both centred on it", () => {
		let line = mount(
			<CartLine>
				<CartLine.Media>
					<svg />
				</CartLine.Media>
				<CartLine.Name>Al pastor trio</CartLine.Name>
				<CartLine.Details>Blue corn · Verde</CartLine.Details>
				<CartLine.Price>$11.50</CartLine.Price>
				<CartLine.Action>
					<button type="button">Remove</button>
				</CartLine.Action>
			</CartLine>,
		);
		expect(line.textContent).toBe("Al pastor trioBlue corn · Verde$11.50Remove");
		let media = part(line, "media").getBoundingClientRect();
		let name = part(line, "name").getBoundingClientRect();
		let details = part(line, "details").getBoundingClientRect();
		let price = part(line, "price").getBoundingClientRect();
		let action = part(line, "action").getBoundingClientRect();
		expect(media.right).toBeLessThanOrEqual(name.left);
		expect(action.left).toBeGreaterThanOrEqual(name.right);
		expect(name.bottom).toBeLessThanOrEqual(details.top);
		expect(details.bottom).toBeLessThanOrEqual(price.top);
		let textMiddle = (name.top + price.bottom) / 2;
		expect(Math.abs((action.top + action.bottom) / 2 - textMiddle)).toBeLessThan(2);
	});

	test("centres the text on a picture taller than it", () => {
		let line = mount(
			<CartLine>
				<CartLine.Media>
					<svg />
				</CartLine.Media>
				<CartLine.Name>Horchata</CartLine.Name>
			</CartLine>,
		);
		let media = part(line, "media").getBoundingClientRect();
		let name = part(line, "name").getBoundingClientRect();
		expect(Math.abs((media.top + media.bottom) / 2 - (name.top + name.bottom) / 2)).toBeLessThan(2);
	});

	test("starts the text at the line's edge without a picture or an action", () => {
		let line = mount(
			<CartLine>
				<CartLine.Name>Horchata</CartLine.Name>
				<CartLine.Price>$8.00</CartLine.Price>
			</CartLine>,
		);
		expect(part(line, "name").getBoundingClientRect().left).toBe(line.getBoundingClientRect().left);
		expect(line.children).toHaveLength(2);
	});

	test("draws a part alone", () => {
		mounted = render(<CartLine.Media background="rgb(1, 2, 3)">x</CartLine.Media>);
		let media = mounted.container.querySelector<HTMLElement>('[data-slot="cart-line-media"]')!;
		expect(getComputedStyle(media).backgroundColor).toBe("rgb(1, 2, 3)");
	});
});
