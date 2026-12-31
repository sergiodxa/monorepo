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
import { userEvent } from "vitest/browser";

import { rightToLeft } from "../test/direction.js";

import { Menubar } from "./menubar.js";
import { menubarKeys } from "./mixins/menubar-keys.js";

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

describe("Menubar right to left", () => {
	test("moves between triggers the way the arrow key points", async () => {
		rightToLeft();
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<Menubar aria-label="Editor" mix={[menubarKeys()]}>
				<Menubar.Trigger commandfor="menu-file">File</Menubar.Trigger>
				<Menubar.Trigger commandfor="menu-edit">Edit</Menubar.Trigger>
				<Menubar.Trigger commandfor="menu-view">View</Menubar.Trigger>
			</Menubar>,
			{ container: host },
		);
		let [file, edit] = host.querySelectorAll<HTMLElement>('[role="menuitem"]');
		file!.focus();

		await userEvent.keyboard("{ArrowLeft}");
		expect(document.activeElement).toBe(edit);
		await userEvent.keyboard("{ArrowRight}");
		expect(document.activeElement).toBe(file);
	});
});
