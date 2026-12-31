/**
 * Reads a single checkbox's colors in a real browser: an invalid one draws its box and its label
 * in the danger tone, checked or not, and a required one waits for the reader before it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Checkbox } from "./checkbox.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in the page and returns its host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** The colors a checkbox draws its box's border and its label in. */
function colors(host: HTMLElement) {
	host.style.setProperty("--ui-danger-bg-solid", "rgb(200, 0, 0)");
	host.style.setProperty("--ui-danger-fg", "rgb(180, 0, 0)");
	let label = host.querySelector("label")!;
	let box = label.querySelector<HTMLElement>('[data-slot="box"]')!;
	box.style.transition = "none";
	return { border: getComputedStyle(box).borderTopColor, text: getComputedStyle(label).color };
}

describe("Checkbox", () => {
	test("draws an invalid checkbox in the danger tone", () => {
		let host = mount(<Checkbox aria-invalid="true">Accept the terms</Checkbox>);
		expect(colors(host)).toEqual({ border: "rgb(200, 0, 0)", text: "rgb(180, 0, 0)" });
	});

	test("keeps the danger border on a checked box of another color", () => {
		let host = mount(
			<Checkbox color="brand" aria-invalid="true" defaultChecked>
				Accept the terms
			</Checkbox>,
		);
		expect(colors(host).border).toBe("rgb(200, 0, 0)");
	});

	test("leaves an untouched required checkbox in its own tone", () => {
		let host = mount(<Checkbox required>Accept the terms</Checkbox>);
		expect(colors(host).border).not.toBe("rgb(200, 0, 0)");
		expect(colors(host).text).not.toBe("rgb(180, 0, 0)");
	});
});
