/**
 * Lays the menu bar out in a real browser: one row where its triggers fit, and more lines
 * inside the bar where they do not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Menubar } from "./menubar.js";

import "../reset.css";
import "../theme.css";

const ENTRIES = ["File", "Edit", "View", "Insert", "Help", "History"];

/** Mounts an editor's bar in a host `width` pixels wide and returns the bar. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<Menubar aria-label="Editor">
			{ENTRIES.map((entry) => (
				<Menubar.Trigger key={entry} commandfor={`menu-${entry}`}>
					{entry}
				</Menubar.Trigger>
			))}
		</Menubar>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>('[role="menubar"]')!;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("Menubar", () => {
	test("keeps every trigger inside a phone-width bar", () => {
		let bar = mount(300);
		let edge = bar.getBoundingClientRect();

		expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth);
		for (let trigger of bar.children) {
			let box = trigger.getBoundingClientRect();
			expect(box.right).toBeLessThanOrEqual(edge.right);
			expect(box.bottom).toBeLessThanOrEqual(edge.bottom);
		}
	});

	test("sets the triggers on one row where they fit", () => {
		let tops = [...mount(800).children].map((trigger) => trigger.getBoundingClientRect().top);
		expect(new Set(tops).size).toBe(1);
	});
});
