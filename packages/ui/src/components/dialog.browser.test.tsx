/**
 * Measures an open dialog in a real browser: on a screen narrower than the dialog it keeps a
 * margin at both edges, so its corners and the page behind it stay visible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { Dialog } from "./dialog.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Opens a dialog as a modal and returns the box it is drawn in. */
function openDialog(): DOMRect {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(<Dialog aria-label="Invite people">Invite people</Dialog>, { container: host });
	let dialog = host.querySelector("dialog")!;
	dialog.showModal();
	for (let animation of dialog.getAnimations()) animation.finish();
	return dialog.getBoundingClientRect();
}

describe("Dialog", () => {
	test("keeps a margin at both edges of a phone", async () => {
		await page.viewport(390, 800);
		let { left, width } = openDialog();
		expect([left, width]).toEqual([16, 358]);
	});

	test("stays 32rem wide where there is room", async () => {
		await page.viewport(1000, 800);
		expect(openDialog().width).toBe(512);
	});
});
