/**
 * Draws a context menu's checked rows and submenu trigger in a real browser: the check mark
 * follows `aria-checked` while the label holds its place, and a trailing chevron ends the row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { grow } from "@sdxc/u/layout";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { ContextMenu } from "./context-menu.js";

import "../reset.css";
import "../theme.css";

/** Mounts rows in an open menu and returns its surface. */
function mount(rows: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	render(
		<ContextMenu id="menu" aria-label="File actions">
			{rows}
		</ContextMenu>,
		{ container: host },
	);
	let menu = document.getElementById("menu")!;
	menu.showPopover();
	return menu;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("ContextMenu.CheckboxItem", () => {
	test("shows a check mark while checked, on the surface every other row sits on", () => {
		let menu = mount(
			<>
				<ContextMenu.CheckboxItem aria-checked="true">Hidden files</ContextMenu.CheckboxItem>
				<ContextMenu.CheckboxItem>Extensions</ContextMenu.CheckboxItem>
			</>,
		);
		let [checked, unchecked] = menu.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]');

		expect(getComputedStyle(checked!.querySelector("svg")!).visibility).toBe("visible");
		expect(getComputedStyle(unchecked!.querySelector("svg")!).visibility).toBe("hidden");
		expect(unchecked!.getAttribute("aria-checked")).toBe("false");
		expect(getComputedStyle(checked!).backgroundColor).toBe(
			getComputedStyle(unchecked!).backgroundColor,
		);

		unchecked!.setAttribute("aria-checked", "true");
		expect(getComputedStyle(unchecked!.querySelector("svg")!).visibility).toBe("visible");
	});

	test("announces the checked state", async () => {
		mount(<ContextMenu.CheckboxItem aria-checked>Hidden files</ContextMenu.CheckboxItem>);
		await expect
			.element(page.getByRole("menuitemcheckbox", { name: "Hidden files", checked: true }))
			.toBeInTheDocument();
	});
});

describe("ContextMenu.RadioItem", () => {
	test("marks the current pick alone", () => {
		let menu = mount(
			<>
				<ContextMenu.RadioItem aria-checked={false}>Name</ContextMenu.RadioItem>
				<ContextMenu.RadioItem aria-checked={true}>Date</ContextMenu.RadioItem>
			</>,
		);
		let marks = [...menu.querySelectorAll('[role="menuitemradio"] > svg')].map(
			(mark) => getComputedStyle(mark).visibility,
		);
		expect(marks).toEqual(["hidden", "visible"]);
	});
});

describe("ContextMenu.SubTrigger", () => {
	test("ends its chevron where other rows end their shortcut", () => {
		let menu = mount(
			<>
				<ContextMenu.Item>
					Duplicate
					<ContextMenu.Shortcut>⌘D</ContextMenu.Shortcut>
				</ContextMenu.Item>
				<ContextMenu.SubTrigger commandfor="share" command="toggle-popover">
					<span mix={[grow()]}>Send a copy</span>
					<svg aria-hidden="true" />
				</ContextMenu.SubTrigger>
			</>,
		);
		let [shortcut, chevron] = [...menu.querySelectorAll('[role="menuitem"]')].map(
			(row) => row.lastElementChild!.getBoundingClientRect().right,
		);
		expect(chevron).toBeCloseTo(shortcut!, 0);
	});
});
