/**
 * Draws a refused code in a real browser: one outline around all the digits, with each box and
 * the focused one looking as they always do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { CodeField } from "~/resources/components/code-field";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts the field and returns its group with the boxes in it. */
function mount(error: string | null) {
	mounted = render(
		<CodeField id="code" label="Code" digits={["1", "2", "3", "4", "5", "6"]} error={error} />,
	);
	let group = mounted.container.querySelector<HTMLElement>('[role="group"]')!;
	return { group, boxes: [...group.querySelectorAll("input")] };
}

/** Whether an element draws an outline. */
function outlined(element: Element): boolean {
	return getComputedStyle(element).outlineStyle !== "none";
}

test("outlines the whole code once when it was refused", () => {
	let { group, boxes } = mount("That code is not right.");

	expect(outlined(group)).toBe(true);
	expect(boxes.filter(outlined)).toHaveLength(0);
	expect(boxes.every((box) => box.getAttribute("aria-invalid") === "true")).toBe(true);
});

test("outlines nothing while there is no refusal", () => {
	let { group, boxes } = mount(null);

	expect([group, ...boxes].filter(outlined)).toHaveLength(0);
});

test("keeps the row together in a page wider than it", () => {
	let { group } = mount(null);
	mounted!.container.style.width = "50rem";

	expect(group.getBoundingClientRect().width).toBe(352);
});
