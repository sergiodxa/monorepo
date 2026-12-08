/**
 * Renders `RankedList` in a real browser: ranks drawn before each label or dropped, the
 * figure held to the row's end in any order, and a long label wrapping beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { RankedList } from "./ranked-list.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` into a fresh host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 320): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** The rows of the list inside `host`. */
function rows(host: HTMLElement): HTMLElement[] {
	return [...host.querySelectorAll<HTMLElement>("[data-slot=ranked-list-item]")];
}

describe("RankedList", () => {
	test("draws each row's rank from the list counter before the label", () => {
		let host = mount(
			<RankedList>
				<RankedList.Item>
					<RankedList.Label href="/a">Alpha</RankedList.Label>
					<RankedList.Value>775</RankedList.Value>
				</RankedList.Item>
				<RankedList.Item>
					<RankedList.Label href="/b">Beta</RankedList.Label>
					<RankedList.Value>12</RankedList.Value>
				</RankedList.Item>
			</RankedList>,
		);
		let list = host.querySelector("ol")!;
		expect(list.tagName).toBe("OL");
		expect(getComputedStyle(list).listStyleType).toBe("none");
		let [first] = rows(host);
		let marker = getComputedStyle(first!, "::before");
		expect(marker.content).toContain("counter(list-item)");
		expect(marker.fontVariantNumeric).toBe("tabular-nums");
		let label = first!.querySelector("[data-slot=ranked-list-label]")!;
		expect(label.tagName).toBe("A");
		expect(label.getBoundingClientRect().left).toBeGreaterThan(first!.getBoundingClientRect().left);
	});

	test("counts the ranks up row by row, so the tenth rank draws two digits", () => {
		let host = mount(
			<RankedList style={{ "--ui-ranked-list-number-width": "0px" }}>
				{Array.from({ length: 10 }, (_, index) => (
					<RankedList.Item>
						<RankedList.Label>Row {index + 1}</RankedList.Label>
					</RankedList.Item>
				))}
			</RankedList>,
		);
		let lefts = rows(host).map(
			(row) => row.querySelector("[data-slot=ranked-list-label]")!.getBoundingClientRect().left,
		);
		expect(new Set(lefts.slice(0, 9)).size).toBe(1);
		expect(lefts[9]).toBeGreaterThan(lefts[0]!);
	});

	test("drops the ranks when numbered is false", () => {
		let host = mount(
			<RankedList numbered={false}>
				<RankedList.Item>
					<RankedList.Label>Alpha</RankedList.Label>
					<RankedList.Value>775</RankedList.Value>
				</RankedList.Item>
			</RankedList>,
		);
		let [first] = rows(host);
		expect(getComputedStyle(first!, "::before").content).toBe("none");
		let label = first!.querySelector("[data-slot=ranked-list-label]")!;
		expect(label.tagName).toBe("SPAN");
		expect(label.getBoundingClientRect().left).toBe(first!.getBoundingClientRect().left);
	});

	test("holds the value to the row's end whichever order the parts are written in", () => {
		let host = mount(
			<RankedList>
				<RankedList.Item>
					<RankedList.Value>9</RankedList.Value>
					<RankedList.Label>Value written first</RankedList.Label>
				</RankedList.Item>
				<RankedList.Item>
					<RankedList.Label>Label written first</RankedList.Label>
					<RankedList.Value>1,204</RankedList.Value>
				</RankedList.Item>
			</RankedList>,
		);
		for (let row of rows(host)) {
			let value = row.querySelector("[data-slot=ranked-list-value]")!;
			let label = row.querySelector("[data-slot=ranked-list-label]")!;
			expect(value.getBoundingClientRect().right).toBeCloseTo(row.getBoundingClientRect().right, 0);
			expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
				value.getBoundingClientRect().left,
			);
			expect(getComputedStyle(value).fontVariantNumeric).toBe("tabular-nums");
		}
	});

	test("lets a long label wrap without pushing the value out of the row", () => {
		let host = mount(
			<RankedList>
				<RankedList.Item>
					<RankedList.Label href="/long">
						A very long title that cannot possibly fit on a single line of this narrow list
					</RankedList.Label>
					<RankedList.Value>1,234,567</RankedList.Value>
				</RankedList.Item>
			</RankedList>,
			200,
		);
		let [row] = rows(host);
		let label = row!.querySelector<HTMLElement>("[data-slot=ranked-list-label]")!;
		let value = row!.querySelector<HTMLElement>("[data-slot=ranked-list-value]")!;
		let lineHeight = Number.parseFloat(getComputedStyle(label).lineHeight);
		expect(label.getBoundingClientRect().height).toBeGreaterThan(lineHeight * 1.5);
		expect(value.getBoundingClientRect().right).toBeLessThanOrEqual(
			row!.getBoundingClientRect().right + 0.5,
		);
		expect(value.getBoundingClientRect().height).toBeLessThan(lineHeight * 1.5);
		expect(row!.scrollWidth).toBeLessThanOrEqual(row!.clientWidth);
	});

	test("gives the label the whole row when the value is left out", () => {
		let host = mount(
			<RankedList numbered={false}>
				<RankedList.Item>
					<RankedList.Label>Alone</RankedList.Label>
				</RankedList.Item>
			</RankedList>,
		);
		let [row] = rows(host);
		let label = row!.querySelector("[data-slot=ranked-list-label]")!;
		expect(label.getBoundingClientRect().width).toBeCloseTo(row!.getBoundingClientRect().width, 0);
	});

	test("draws an item alone, numbered", () => {
		let item = mount(
			<RankedList.Item>
				<RankedList.Label>Solo</RankedList.Label>
			</RankedList.Item>,
		).querySelector<HTMLElement>("[data-slot=ranked-list-item]")!;
		expect(getComputedStyle(item, "::before").content).toContain("counter(list-item)");
	});
});

describe("RankedList custom properties", () => {
	test("restyle the rank, the value and the row gap from the list", () => {
		let host = mount(
			<RankedList
				style={{
					"--ui-ranked-list-number-fg": "rgb(1, 2, 3)",
					"--ui-ranked-list-value-fg": "rgb(4, 5, 6)",
					"--ui-ranked-list-row-gap": "20px",
				}}
			>
				<RankedList.Item>
					<RankedList.Label>Alpha</RankedList.Label>
					<RankedList.Value>2</RankedList.Value>
				</RankedList.Item>
				<RankedList.Item>
					<RankedList.Label>Beta</RankedList.Label>
					<RankedList.Value>1</RankedList.Value>
				</RankedList.Item>
			</RankedList>,
		);
		let [first, second] = rows(host);
		expect(getComputedStyle(first!, "::before").color).toBe("rgb(1, 2, 3)");
		expect(getComputedStyle(first!.querySelector("[data-slot=ranked-list-value]")!).color).toBe(
			"rgb(4, 5, 6)",
		);
		expect(second!.getBoundingClientRect().top - first!.getBoundingClientRect().bottom).toBe(20);
	});
});
