/**
 * Renders `Input` as a file field in a real browser: its picker button is drawn in the
 * library's style, and the field keeps the height of every other one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, expect, test } from "vitest";

import { Input } from "./input.js";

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

test("draws a file field's button as a borderless tinted one, at the height of any field", () => {
	let host = mount(<Input type="file" aria-label="Avatar" />);
	host.style.setProperty("--ui-neutral-bg-tint-hover", "rgb(1, 2, 3)");
	let field = host.querySelector("input")!;
	let button = getComputedStyle(field, "::file-selector-button");

	expect(field.getBoundingClientRect().height).toBe(40);
	expect(button.borderTopWidth).toBe("0px");
	expect(button.backgroundColor).toBe("rgb(1, 2, 3)");
	expect(button.fontSize).toBe("14px");
	expect(Number.parseFloat(button.borderTopLeftRadius)).toBeGreaterThan(0);
});
