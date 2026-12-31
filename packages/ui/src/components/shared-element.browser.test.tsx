/**
 * Renders a shared element in a real browser: it lays out as a block by default, and a `display`
 * the caller passes through `css()` or a utility is the one it gets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { css } from "@remix-run/component";
import { render } from "@remix-run/component/test";
import { hstack } from "@sdxc/u/layout";
import { afterEach, describe, expect, test } from "vitest";

import { SharedElement } from "./shared-element.js";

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

/** The `display` the shared element in `host` computes to. */
function display(host: HTMLElement): string {
	return getComputedStyle(host.querySelector("#cover")!).display;
}

describe("SharedElement", () => {
	test("lays out as a block by default", () => {
		expect(display(mount(<SharedElement id="cover" />))).toBe("block");
	});

	test("takes a display passed through css(), even one another element brought in first", () => {
		let host = mount(
			<div>
				<div mix={css({ display: "inline-grid" })} />
				<SharedElement id="cover" mix={css({ display: "inline-grid" })} />
			</div>,
		);
		expect(display(host)).toBe("inline-grid");
	});

	test("takes a display passed through a utility", () => {
		expect(display(mount(<SharedElement id="cover" mix={hstack({ gap: 2 })} />))).toBe("flex");
	});
});
