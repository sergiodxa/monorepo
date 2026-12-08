/**
 * Lays numbered steps out in a real browser and measures the counter discs and the rail
 * between them: the rail starts under one disc and stops short of the next, titles are
 * headings at the right depth with their anchors, and nothing overflows a phone column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";
import { Typeset } from "../components/typeset.js";

import { Steps } from "./steps.js";

import "../reset.css";
import "../theme.css";

/** Mounts a node in a column of the given width. */
function mount(node: RemixNode, width = 640): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	return render(node, { container: host }).container;
}

/** Three steps with a paragraph of body copy each, the last one with a long code line. */
function procedure(): RemixNode {
	return (
		<Steps>
			<Steps.Item>
				<Steps.Title id="add-a-monitor">Add a monitor</Steps.Title>
				<p>Paste the URL you want watched and pick how often it is checked.</p>
			</Steps.Item>
			<Steps.Item>
				<Steps.Title id="pick-who-gets-paged">Pick who gets paged</Steps.Title>
				<p>Route alerts to a person or a rotation.</p>
			</Steps.Item>
			<Steps.Item>
				<Steps.Title>Verify the webhook</Steps.Title>
				<pre style={{ overflowX: "auto", maxWidth: "100%" }}>
					{`curl -X POST https://uptime.example.com/hooks/test --data '{"monitor":"checkout"}'`}
				</pre>
			</Steps.Item>
		</Steps>
	);
}

/** The box of an item's `::before` or `::after`, in viewport coordinates. */
function pseudoBox(item: Element, which: "::before" | "::after") {
	let style = getComputedStyle(item, which);
	let box = item.getBoundingClientRect();
	let top = box.top + parseFloat(style.top);
	let left = box.left + parseFloat(style.left);
	return { top, left, height: parseFloat(style.height), width: parseFloat(style.width), style };
}

describe("Steps", () => {
	test("numbers each step in a 28px ringed disc", () => {
		let items = mount(procedure()).querySelectorAll('[data-slot="steps-item"]');

		expect(items).toHaveLength(3);
		expect(getComputedStyle(items[1]!, "::before").content).toBe("counter(ui-docs-step)");
		for (let item of items) {
			let disc = pseudoBox(item, "::before");
			expect(disc.width).toBe(28);
			expect(disc.height).toBe(28);
			expect(disc.style.boxShadow).toContain("inset");
			expect(disc.style.boxShadow).toContain("1px");
		}
	});

	test("runs a 1px rail from under each disc and stops it short of the next disc", () => {
		let items = [...mount(procedure()).querySelectorAll('[data-slot="steps-item"]')];

		for (let index = 0; index < items.length - 1; index++) {
			let disc = pseudoBox(items[index]!, "::before");
			let rail = pseudoBox(items[index]!, "::after");
			let next = pseudoBox(items[index + 1]!, "::before");

			expect(rail.width).toBe(1);
			expect(rail.top).toBeGreaterThan(disc.top + disc.height);
			expect(rail.top + rail.height).toBeLessThan(next.top);
			expect(next.top - (rail.top + rail.height)).toBeLessThanOrEqual(8);
			expect(Math.abs(rail.left + 0.5 - (disc.left + disc.width / 2))).toBeLessThan(1);
		}
		expect(getComputedStyle(items.at(-1)!, "::after").content).toBe("none");
	});

	test("centres each title's first line on its disc", () => {
		let item = mount(procedure()).querySelector('[data-slot="steps-item"]')!;
		let disc = pseudoBox(item, "::before");
		let title = item.querySelector('[data-slot="steps-title"]')!.getBoundingClientRect();

		expect(Math.abs(title.top + 14 - (disc.top + disc.height / 2))).toBeLessThan(2);
		expect(title.left).toBeGreaterThan(disc.left + disc.width);
	});

	test("renders titles as h2 headings with their ids when no scope wraps the list", () => {
		let root = mount(procedure());
		let headings = [...root.querySelectorAll('[data-slot="steps-title"]')];

		expect(headings.map((heading) => heading.tagName)).toEqual(["H2", "H2", "H2"]);
		expect(headings[0]!.id).toBe("add-a-monitor");
		expect(root.querySelector("#pick-who-gets-paged")!.textContent).toBe("Pick who gets paged");
		expect(root.querySelector("ol")).not.toBeNull();
	});

	test("nests one level under the surrounding heading scope, and honours an explicit level", () => {
		let scoped = mount(<HeadingScope level={2}>{procedure()}</HeadingScope>);
		let fixed = mount(
			<Steps level={4}>
				<Steps.Item>
					<Steps.Title>One</Steps.Title>
					Body
				</Steps.Item>
			</Steps>,
		);

		expect(scoped.querySelector('[data-slot="steps-title"]')!.tagName).toBe("H3");
		expect(fixed.querySelector('[data-slot="steps-title"]')!.tagName).toBe("H4");
	});

	test("draws a title alone as a heading with its counter-high line", () => {
		let title = mount(<Steps.Title id="alone">Alone</Steps.Title>).querySelector<HTMLElement>(
			'[data-slot="steps-title"]',
		)!;

		expect(title.id).toBe("alone");
		expect(getComputedStyle(title).lineHeight).toBe("28px");
	});

	test("draws a step without a title, its content beside the counter", () => {
		let item = mount(
			<Steps>
				<Steps.Item>
					<p id="only">Just the instruction.</p>
				</Steps.Item>
			</Steps>,
		).querySelector('[data-slot="steps-item"]')!;

		expect(item.querySelector('[data-slot="steps-title"]')).toBeNull();
		expect(item.querySelector("#only")!.getBoundingClientRect().left).toBeGreaterThan(
			item.getBoundingClientRect().left + 28,
		);
	});

	test("keeps a long code line inside a 320px column", () => {
		let root = mount(procedure(), 320);
		let list = root.querySelector("ol")!;

		expect(list.getBoundingClientRect().width).toBeLessThanOrEqual(320);
		expect(root.scrollWidth).toBeLessThanOrEqual(320);
		for (let item of root.querySelectorAll('[data-slot="steps-item"]')) {
			expect(item.getBoundingClientRect().right).toBeLessThanOrEqual(
				list.getBoundingClientRect().right,
			);
		}
	});

	test("takes the prose flow above it inside Typeset, as a paragraph does", () => {
		let root = mount(
			<Typeset preset="docs">
				<p id="first">Add the domain, then create one DNS record.</p>
				<p id="second">Driftwood serves the site once it resolves.</p>
				{procedure()}
			</Typeset>,
		);
		let first = root.querySelector("#first")!.getBoundingClientRect();
		let second = root.querySelector("#second")!.getBoundingClientRect();
		let list = root.querySelector("ol")!.getBoundingClientRect();

		expect(list.top - second.bottom).toBeGreaterThan(0);
		expect(list.top - second.bottom).toBeCloseTo(second.top - first.bottom, 0);
	});

	test("keeps the same title-to-content gap inside Typeset as outside it", () => {
		let gap = (root: HTMLElement) => {
			let title = root.querySelector('[data-slot="steps-title"]')!.getBoundingClientRect();
			let content = root
				.querySelector('[data-slot="steps-title"]')!
				.nextElementSibling!.getBoundingClientRect();
			return content.top - title.bottom;
		};
		let bare = gap(mount(procedure()));
		let typeset = gap(mount(<Typeset preset="docs">{procedure()}</Typeset>));

		expect(typeset).toBeCloseTo(bare, 0);
	});
});
