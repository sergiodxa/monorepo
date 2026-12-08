/**
 * Lays a price list out in a real browser: the price keeps its own line end however long the
 * name grows, the leader fills the gap between them, and the groups fold into one column once
 * the list is narrower than two of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { describe, expect, test } from "vitest";

import { PriceList } from "./price-list.js";

/** Mounts a node in a column of the given width. */
function mount(width: number, node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	return render(node, { container: host }).container;
}

/** Two groups, one item with a name long enough to wrap in a phone column. */
function menu(): RemixNode {
	return (
		<PriceList>
			<PriceList.Group>
				<PriceList.Header>
					<PriceList.Title>Bread</PriceList.Title>
					<PriceList.Lead>From 7 am</PriceList.Lead>
				</PriceList.Header>
				<PriceList.Items>
					<PriceList.Item>
						<PriceList.Name>Country sourdough</PriceList.Name>
						<PriceList.Price>$9.00</PriceList.Price>
						<PriceList.Description>Two-day ferment</PriceList.Description>
					</PriceList.Item>
					<PriceList.Item>
						<PriceList.Name>Seeded rye with sunflower, pumpkin and flax seeds</PriceList.Name>
						<PriceList.Price>$11.50</PriceList.Price>
					</PriceList.Item>
				</PriceList.Items>
			</PriceList.Group>
			<PriceList.Group>
				<PriceList.Header>
					<PriceList.Title>Pastry</PriceList.Title>
				</PriceList.Header>
				<PriceList.Items>
					<PriceList.Item>
						<PriceList.Name>Butter croissant</PriceList.Name>
						<PriceList.Price>$4.25</PriceList.Price>
					</PriceList.Item>
				</PriceList.Items>
			</PriceList.Group>
		</PriceList>
	);
}

describe("PriceList layout", () => {
	test("keeps every price on one line at the row's end, with the leader between", () => {
		let root = mount(300, menu());
		for (let item of root.querySelectorAll('[data-slot="price-list-item"]')) {
			let row = item.getBoundingClientRect();
			let name = item.querySelector('[data-slot="price-list-name"]')!.getBoundingClientRect();
			let price = item.querySelector('[data-slot="price-list-price"]')!;
			let leader = getComputedStyle(item, "::before");
			let box = price.getBoundingClientRect();
			let range = document.createRange();
			range.selectNodeContents(price);

			expect(range.getClientRects()).toHaveLength(1);
			expect(Math.abs(box.right - row.right)).toBeLessThan(1);
			expect(box.left - name.right).toBeGreaterThanOrEqual(24 + 16 - 1);
			expect(leader.content).toBe(`""`);
		}
	});

	test("puts groups side by side when two fit, and stacks them when they do not", () => {
		let wide = mount(800, menu());
		let [first, second] = wide.querySelectorAll('[data-slot="price-list-group"]');
		expect(second!.getBoundingClientRect().top).toBe(first!.getBoundingClientRect().top);

		let narrow = mount(360, menu());
		let [top, bottom] = narrow.querySelectorAll('[data-slot="price-list-group"]');
		expect(bottom!.getBoundingClientRect().top).toBeGreaterThan(
			top!.getBoundingClientRect().bottom,
		);
	});
});

describe("PriceList parts", () => {
	test("lays an item out the same whatever order its parts are written in", () => {
		let root = mount(
			400,
			<PriceList.Items>
				<PriceList.Item>
					<PriceList.Description>Two-day ferment</PriceList.Description>
					<PriceList.Price>$9.00</PriceList.Price>
					<PriceList.Name>Country sourdough</PriceList.Name>
				</PriceList.Item>
			</PriceList.Items>,
		);
		let box = (slot: string) =>
			root.querySelector(`[data-slot="price-list-${slot}"]`)!.getBoundingClientRect();

		expect(box("name").left).toBeLessThan(box("price").left);
		expect(box("description").top).toBeGreaterThanOrEqual(box("name").bottom);
		expect(box("description").left).toBe(box("name").left);
	});
});
