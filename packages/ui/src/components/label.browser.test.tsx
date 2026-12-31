/**
 * Measures a label around its control in a real browser: a switch or checkbox stands a gap away
 * from the text on either side of it, and a label around a text field keeps its inline layout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Label } from "./label.js";
import { Switch } from "./switch.js";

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

/** The boxes of a label's own text and of the control beside it. */
function boxes(host: HTMLElement) {
	let label = host.querySelector("label")!;
	let words = [...label.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!;
	let range = document.createRange();
	range.selectNodeContents(words);
	return {
		text: range.getBoundingClientRect(),
		control: label.querySelector("input")!.getBoundingClientRect(),
	};
}

describe("Label", () => {
	test("sets a switch apart from the text before it", () => {
		let host = mount(
			<Label>
				Deploy alerts
				<Switch name="alerts" />
			</Label>,
		);
		let { text, control } = boxes(host);
		expect(control.left - text.right).toBeCloseTo(8, 0);
	});

	test("sets a checkbox apart from the text after it", () => {
		let host = mount(
			<Label>
				<input type="checkbox" name="digest" />
				Weekly digest
			</Label>,
		);
		let { text, control } = boxes(host);
		expect(text.left - control.right).toBeGreaterThanOrEqual(8);
	});

	test("keeps the inline layout around a text field", () => {
		let host = mount(
			<Label>
				Name
				<input type="text" name="name" />
			</Label>,
		);
		expect(getComputedStyle(host.querySelector("label")!).display).toBe("inline");
	});
});
