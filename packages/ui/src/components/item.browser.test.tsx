/**
 * Lays `Item` out in a real browser in a narrow row, where its actions take a line of their
 * own: they stay inside the row, past the media's indent, and a run too wide for it wraps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Item } from "./item.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: RemixNode, width = 400): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** A row with media, text and `actions` boxes 100px wide, `width` pixels across. */
function mountRow(actions: number, width: number) {
	let host = mount(
		<Item>
			<Item.Media>M</Item.Media>
			<Item.Content>
				<Item.Title>Forward every invoice to the accounting address</Item.Title>
			</Item.Content>
			<Item.Actions>
				{Array.from({ length: actions }, (_, index) => (
					<button key={index} type="button" style={{ inlineSize: "100px" }}>
						Edit
					</button>
				))}
			</Item.Actions>
		</Item>,
		width,
	);
	return {
		row: host.querySelector('[data-slot="item"]')!,
		title: host.querySelector('[data-slot="title"]')!.getBoundingClientRect(),
		buttons: [...host.querySelectorAll("button")].map((button) => button.getBoundingClientRect()),
	};
}

describe("Item.Actions in a narrow row", () => {
	test("takes its own line and ends at the row's inner edge", () => {
		let { row, title, buttons } = mountRow(1, 300);

		expect(buttons[0]!.top).toBeGreaterThanOrEqual(title.bottom);
		expect(buttons[0]!.right).toBeCloseTo(row.getBoundingClientRect().right - 12, 0);
		expect(row.scrollWidth).toBe(row.clientWidth);
	});

	test("wraps a run of actions wider than the row", () => {
		let { row, buttons } = mountRow(3, 300);

		expect(buttons[2]!.top).toBeGreaterThan(buttons[0]!.top);
		expect(row.scrollWidth).toBe(row.clientWidth);
	});
});
