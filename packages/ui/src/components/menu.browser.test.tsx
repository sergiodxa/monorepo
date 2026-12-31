/**
 * Opens `Menu` in a real browser beside each edge of the window: it keeps its content's own
 * width and stays inside, in either writing direction. A chosen row's detail reads on its fill.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { fg } from "@sdxc/u/color";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { rightToLeft } from "../test/direction.js";

import type { Popover } from "./popover.js";

import { Menu } from "./menu.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** Two rows, one of them wider than what an edge leaves beside the button. */
const ROWS = (
	<>
		<Menu.Item>Pin</Menu.Item>
		<Menu.Item>Keep the tracking parameters of its links</Menu.Item>
	</>
);

beforeEach(async () => {
	await page.viewport(800, 600);
});

afterEach(() => {
	document.body.replaceChildren();
});

/** Opens a menu from a button placed by `style` and returns both boxes once it settles. */
async function open(style: string, placement?: Popover.Placement, rows: RemixNode = ROWS) {
	let host = document.createElement("div");
	host.style.cssText = `position: fixed; inset-block-start: 200px; ${style}`;
	document.body.appendChild(host);
	render(
		<>
			<button type="button" popovertarget="menu">
				More
			</button>
			<Menu id="menu" aria-label="More" placement={placement}>
				{rows}
			</Menu>
		</>,
		{ container: host },
	);
	let button = host.querySelector("button")!;
	button.click();
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
	return {
		button: button.getBoundingClientRect(),
		menu: host.querySelector("#menu")!.getBoundingClientRect(),
		heights: [...host.querySelectorAll('[role="menuitem"]')].map(
			(row) => row.getBoundingClientRect().height,
		),
	};
}

describe("Menu beside the window's edge", () => {
	for (let direction of ["ltr", "rtl"]) {
		for (let [edge, style, placement] of [
			["right", "right: 160px", "bottom-start"],
			["left", "left: 160px", "bottom-end"],
			["right", "right: 8px", "bottom"],
			["left", "left: 8px", "bottom"],
		] as const) {
			test(`stays inside the ${edge} edge at its own width, ${placement} in ${direction}`, async () => {
				if (direction === "rtl") rightToLeft();
				let { button, menu, heights } = await open(style, placement);

				expect(menu.left).toBeGreaterThanOrEqual(0);
				expect(menu.right).toBeLessThanOrEqual(800);
				expect(heights[1]).toBe(heights[0]);
				expect(menu.top).toBeGreaterThanOrEqual(button.bottom);
			});
		}
	}

	test("folds a row wider than the window", async () => {
		await page.viewport(320, 600);
		let { menu, heights } = await open(
			"right: 8px",
			undefined,
			<>
				<Menu.Item>Pin</Menu.Item>
				<Menu.Item>{"Keep the tracking parameters ".repeat(4)}</Menu.Item>
			</>,
		);

		expect(menu.left).toBeGreaterThanOrEqual(0);
		expect(menu.right).toBeLessThanOrEqual(320);
		expect(heights[1]).toBeGreaterThan(heights[0]!);
	});
});

describe("Menu.Item", () => {
	test("sets a chosen row's muted detail in the ink of its fill", () => {
		let host = document.createElement("div");
		host.style.cssText = "--ui-neutral-fg-muted: rgb(90 90 90); --ui-brand-fg-on-solid: white";
		document.body.appendChild(host);
		render(
			<>
				<Menu.Item aria-selected="true">
					Essays <span mix={fg("neutral.muted")}>2 weeks</span>
				</Menu.Item>
				<Menu.Item>
					News <span mix={fg("neutral.muted")}>18 hours</span>
				</Menu.Item>
			</>,
			{ container: host },
		);
		let inks = [...host.querySelectorAll("button")].map((row) => [
			getComputedStyle(row).color,
			getComputedStyle(row.querySelector("span")!).color,
		]);

		expect(inks[0]![1]).toBe(inks[0]![0]);
		expect(inks[1]![1]).not.toBe(inks[1]![0]);
	});
});
