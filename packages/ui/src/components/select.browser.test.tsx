/**
 * Opens `Select` in a real browser and checks the list it shows: the styled one in place of the
 * operating system's menu, close to its field, inside the screen, scrolled to the choice, and
 * driven by the keyboard the way a native list is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Select } from "./select.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** The space the list keeps from its field, in pixels. */
const GAP = 4;

/** The two neutral steps and the solid brand step the list is drawn with, which an app's palette supplies. */
const PALETTE = `:root {
	--ui-color-neutral-50: rgb(250 250 250);
	--ui-color-neutral-100: rgb(245 245 245);
	--ui-color-neutral-900: rgb(23 23 23);
	--ui-color-neutral-950: rgb(23 23 23);
	--ui-color-brand-600: rgb(0 0 200);
}`;

/** Where a test puts its field, and what it lists. */
interface Scene {
	style?: string;
	options?: string[];
	selected?: string;
	trigger?: boolean;
}

let mounted: RenderResult | undefined;
let palette: HTMLStyleElement;

beforeEach(async () => {
	await page.viewport(800, 600);
	palette = document.createElement("style");
	palette.textContent = PALETTE;
	document.head.appendChild(palette);
});

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	palette.remove();
	document.documentElement.className = "";
	document.body.replaceChildren();
});

/** Names for a list longer than any screen here shows at once. */
function cities(count: number): string[] {
	return Array.from({ length: count }, (_, index) => `City ${index}`);
}

/** Places a 200px field on the page and returns it, closed. */
function mount({ style = "", options = cities(40), selected, trigger }: Scene = {}) {
	let host = document.createElement("div");
	host.style.cssText = `position: fixed; top: 40px; left: 40px; width: 200px; ${style}`;
	document.body.appendChild(host);
	mounted = render(
		<Select aria-label="City">
			{trigger && <Select.Trigger />}
			{options.map((name) => (
				<Select.Option key={name} value={name} selected={name === selected}>
					{name}
				</Select.Option>
			))}
		</Select>,
		{ container: host },
	);
	return host.querySelector("select")!;
}

/** The computed style of a field's list. */
function pickerStyle(select: HTMLSelectElement): CSSStyleDeclaration {
	return getComputedStyle(select, "::picker(select)");
}

/** Opens a field with the pointer and waits until its list is laid out. */
async function open(select: HTMLSelectElement) {
	await userEvent.click(select);
	await expect.poll(() => select.matches(":open")).toBe(true);
	await expect.poll(() => select.options[0]!.getBoundingClientRect().width).toBeGreaterThan(0);
}

/** The space between a list's outer edge and its first row: its padding and its border. */
function inset(select: HTMLSelectElement): number {
	let style = pickerStyle(select);
	return parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth);
}

/** Where an open, unscrolled list sits on screen, worked out from its first row. */
function pickerBox(select: HTMLSelectElement) {
	let style = pickerStyle(select);
	let first = select.options[0]!.getBoundingClientRect();
	let top = first.top - inset(select);
	let left = first.left - inset(select);
	return {
		top,
		left,
		bottom: top + parseFloat(style.height),
		right: left + parseFloat(style.width),
	};
}

describe("Select list", () => {
	test.each([true, false])("is the styled one, with a trigger: %s", async (trigger) => {
		let select = mount({ trigger });
		await open(select);

		expect(pickerStyle(select).appearance).toBe("base-select");
	});

	test("opens just under its field, at least as wide", async () => {
		let select = mount();
		await open(select);
		let field = select.getBoundingClientRect();
		let list = pickerBox(select);

		expect(list.top - field.bottom).toBeCloseTo(GAP, 0);
		expect(list.left).toBeCloseTo(field.left, 0);
		expect(list.right - list.left).toBeCloseTo(field.width, 0);
	});

	test("opens the same space above a field at the bottom of the screen", async () => {
		let select = mount({ style: "top: 540px;" });
		await open(select);

		expect(select.getBoundingClientRect().top - pickerBox(select).bottom).toBeCloseTo(GAP, 0);
	});

	test("leaves the field uncovered on a short screen", async () => {
		await page.viewport(700, 300);
		let select = mount({ style: "top: 120px;" });
		await open(select);
		let list = pickerBox(select);

		expect(list.top).toBeGreaterThanOrEqual(select.getBoundingClientRect().bottom);
		expect(list.bottom).toBeLessThanOrEqual(300);
	});

	test("turns toward the side with room for a long option", async () => {
		let select = mount({
			style: "left: 680px; width: 100px;",
			options: ["Price", "Newest arrivals before everything else"],
		});
		await open(select);
		let list = pickerBox(select);

		expect(list.right).toBeCloseTo(780, 0);
		expect(list.right - list.left).toBeGreaterThan(200);
	});

	test("wraps an option wider than the screen", async () => {
		await page.viewport(320, 600);
		let select = mount({ style: "left: 60px;", options: ["Short", "Long name ".repeat(12)] });
		await open(select);
		let list = pickerBox(select);
		let [short, long] = [...select.options].map((option) => option.getBoundingClientRect().height);

		expect(list.left).toBeGreaterThanOrEqual(0);
		expect(list.right).toBeLessThanOrEqual(320);
		expect(long).toBeGreaterThan(short!);
	});

	test("opens scrolled to the choice", async () => {
		let select = mount({ selected: "City 30" });
		await open(select);
		let field = select.getBoundingClientRect();
		let chosen = select.selectedOptions[0]!.getBoundingClientRect();

		expect(parseFloat(pickerStyle(select).height)).toBe(320);
		expect(chosen.top).toBeGreaterThanOrEqual(field.bottom);
		expect(chosen.bottom).toBeLessThanOrEqual(field.bottom + GAP + 320);
	});

	test.each([
		["light", "rgb(250, 250, 250)", "rgb(23, 23, 23)"],
		["dark", null, "rgb(245, 245, 245)"],
	])("takes its colors from the %s theme", async (theme, surface, ink) => {
		document.documentElement.className = theme;
		let select = mount({ selected: "City 1" });
		await open(select);

		if (surface) expect(pickerStyle(select).backgroundColor).toBe(surface);
		else expect(pickerStyle(select).backgroundColor).toMatch(/^oklch\(0\.2\d* /);
		expect(pickerStyle(select).color).toBe(ink);
		expect(getComputedStyle(select.options[0]!).color).toBe(ink);
		expect(getComputedStyle(select.options[1]!).backgroundColor).toBe("rgb(0, 0, 200)");
	});
});

describe("Select keyboard", () => {
	test("opens, moves and picks, then gives focus back to the field", async () => {
		let select = mount({ selected: "City 1" });
		select.focus();
		await userEvent.keyboard(" ");
		await expect.poll(() => document.activeElement).toBe(select.options[1]);

		await userEvent.keyboard("{ArrowDown}{ArrowDown}");
		expect(document.activeElement).toBe(select.options[3]);
		await userEvent.keyboard("{Enter}");

		await expect.poll(() => select.matches(":open")).toBe(false);
		expect(select.value).toBe("City 3");
		expect(document.activeElement).toBe(select);
	});

	test("scrolls to the option the keyboard reaches", async () => {
		let select = mount();
		await open(select);
		await userEvent.keyboard("{End}");
		let last = select.options[39]!;

		await expect.poll(() => document.activeElement).toBe(last);
		await expect.poll(() => last.getBoundingClientRect().bottom).toBeLessThanOrEqual(404);
	});

	test("keeps the choice when Escape closes the list", async () => {
		let select = mount({ selected: "City 1" });
		await open(select);
		await userEvent.keyboard("{ArrowDown}{Escape}");

		await expect.poll(() => select.matches(":open")).toBe(false);
		expect(select.value).toBe("City 1");
	});

	test("finds an option by typing its name", async () => {
		let select = mount({ options: ["Amsterdam", "Berlin", "Lima", "Lisbon"] });
		await open(select);
		await userEvent.keyboard("lis");

		await expect.poll(() => document.activeElement).toBe(select.options[3]);
	});
});

describe("Select field", () => {
	test.each([true, false])("holds a long choice to one line, with a trigger: %s", (trigger) => {
		let long = "Checkout, payments and every other service ".repeat(4);
		let select = mount({ options: [long], trigger });
		let field = select.getBoundingClientRect();
		let style = getComputedStyle(select);

		expect(field.width).toBe(200);
		expect(field.height).toBe(40);
		expect(select.scrollHeight).toBeLessThanOrEqual(field.height);
		expect(style.whiteSpace).toBe("nowrap");
		expect(style.overflow).toBe("clip");
	});

	test("keeps the arrow at its end beside a long choice", () => {
		let columns = getComputedStyle(mount({ options: ["Long name ".repeat(12)] }))
			.gridTemplateColumns.split(" ")
			.map(parseFloat);

		expect(columns[0]! + columns[1]!).toBeCloseTo(174, 0);
		expect(columns[1]).toBeGreaterThan(5);
	});
});

describe("Select arrow", () => {
	/** Whether the browser draws its own arrow in a field. */
	function nativeArrow(select: HTMLSelectElement): boolean {
		return getComputedStyle(select, "::picker-icon").display !== "none";
	}

	test("is the trigger's own when the trigger draws one", () => {
		let select = mount({ trigger: true });

		expect(select.querySelectorAll("button svg")).toHaveLength(1);
		expect(nativeArrow(select)).toBe(false);
	});

	test("is the browser's in a field with no trigger", () => {
		expect(nativeArrow(mount())).toBe(true);
	});

	test("is the browser's when a trigger holds only the value", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<Select aria-label="City">
				<Select.Trigger>
					<Select.Value />
				</Select.Trigger>
				<Select.Option value="lima">Lima</Select.Option>
			</Select>,
			{ container: host },
		);

		expect(nativeArrow(host.querySelector("select")!)).toBe(true);
	});
});

describe("Select.Group divider", () => {
	test("separates a group only from rows above it", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<Select aria-label="Plan">
				<Select.Trigger />
				<Select.Option value="" disabled hidden>
					Choose one
				</Select.Option>
				<Select.Group label="Personal">
					<Select.Option value="free">Free</Select.Option>
				</Select.Group>
				<Select.Group label="Business">
					<Select.Option value="team">Team</Select.Option>
				</Select.Group>
			</Select>,
			{ container: host },
		);
		let widths = [...host.querySelectorAll("optgroup")].map(
			(group) => getComputedStyle(group).borderTopWidth,
		);

		expect(widths).toEqual(["0px", "1px"]);
	});
});
