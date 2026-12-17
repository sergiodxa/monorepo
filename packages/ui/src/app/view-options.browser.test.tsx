/**
 * Drives the view options popover in a real browser: each field's name and value as the URL
 * sets them, defaults when it names none, the parameters it carries for the rest of the page,
 * keyboard choice in the segmented controls, and "Set as default" posting the same fields.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";

import { ViewOptions } from "./view-options.js";

import "../reset.css";
import "../theme.css";

/** A density field, the one control an inline form in these tests holds. */
function Density() {
	return () => (
		<ViewOptions.Field>
			<ViewOptions.Label>Density</ViewOptions.Label>
			<ViewOptions.Segmented name="density" defaultValue="compact">
				<ViewOptions.Option value="compact">Compact</ViewOptions.Option>
				<ViewOptions.Option value="comfortable">Comfortable</ViewOptions.Option>
			</ViewOptions.Segmented>
		</ViewOptions.Field>
	);
}

/** A cool neutral ramp, as an app's stylesheet sets the palette the theme's roles read. */
const PALETTE: Record<string, string> = Object.fromEntries(
	Object.entries({
		50: 0.985,
		100: 0.965,
		200: 0.915,
		300: 0.84,
		400: 0.73,
		500: 0.62,
		600: 0.52,
		700: 0.42,
		800: 0.32,
		900: 0.235,
		950: 0.155,
	}).map(([step, l]) => [`--ui-color-neutral-${step}`, `oklch(${l} 0.012 275)`]),
);

let mounted: RenderResult | undefined;

/** Mounts the popover for `url`, open, and returns its form. */
function mount(url: string): HTMLFormElement {
	mounted = render(
		<ViewOptions id="monitors-view" url={url}>
			<ViewOptions.Trigger>Display</ViewOptions.Trigger>
			<ViewOptions.Popover aria-label="Display">
				<ViewOptions.Field>
					<ViewOptions.Label>Layout</ViewOptions.Label>
					<ViewOptions.Segmented name="layout" defaultValue="table">
						<ViewOptions.Option value="list">List</ViewOptions.Option>
						<ViewOptions.Option value="table">Table</ViewOptions.Option>
						<ViewOptions.Option value="grid">Grid</ViewOptions.Option>
					</ViewOptions.Segmented>
				</ViewOptions.Field>
				<ViewOptions.Field>
					<ViewOptions.Label>Grouping</ViewOptions.Label>
					<ViewOptions.Select name="group" defaultValue="none">
						<ViewOptions.Option value="none">No grouping</ViewOptions.Option>
						<ViewOptions.Option value="status">Status</ViewOptions.Option>
						<ViewOptions.Option value="region">Region</ViewOptions.Option>
					</ViewOptions.Select>
				</ViewOptions.Field>
				<ViewOptions.Field>
					<ViewOptions.Label>Ordering</ViewOptions.Label>
					<ViewOptions.Select name="order" defaultValue="name">
						<ViewOptions.Option value="name">Name</ViewOptions.Option>
						<ViewOptions.Option value="-checked">Last checked</ViewOptions.Option>
					</ViewOptions.Select>
				</ViewOptions.Field>
				<Density />
				<ViewOptions.Field>
					<ViewOptions.Label>Properties</ViewOptions.Label>
					<ViewOptions.Chips name="props" defaultValue={["status", "uptime"]}>
						<ViewOptions.Option value="status">Status</ViewOptions.Option>
						<ViewOptions.Option value="uptime">Uptime</ViewOptions.Option>
						<ViewOptions.Option value="region">Region</ViewOptions.Option>
					</ViewOptions.Chips>
				</ViewOptions.Field>
				<ViewOptions.Actions>
					<ViewOptions.SetDefault action="/settings/views/monitors">
						Set as default
					</ViewOptions.SetDefault>
					<ViewOptions.Apply>Apply</ViewOptions.Apply>
				</ViewOptions.Actions>
			</ViewOptions.Popover>
		</ViewOptions>,
	);
	document.getElementById("monitors-view-popover")!.showPopover();
	return document.querySelector<HTMLFormElement>('form[data-slot="view-options"]')!;
}

/** What `form` sends, as a submit through `submitter` would. */
function sent(form: HTMLFormElement, submitter?: HTMLElement): [string, string][] {
	return [...new FormData(form, submitter)].map(([name, value]) => [
		name,
		typeof value === "string" ? value : value.name,
	]);
}

/** WCAG contrast between two opaque CSS colors, read back as painted from a canvas. */
function contrast(one: string, other: string): number {
	let [a, z] = [one, other].map((color) => {
		let canvas = document.createElement("canvas");
		canvas.width = 1;
		canvas.height = 1;
		let context = canvas.getContext("2d")!;
		context.fillStyle = color;
		context.fillRect(0, 0, 1, 1);
		let [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
			let c = channel / 255;
			return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
	});
	return (Math.max(a!, z!) + 0.05) / (Math.min(a!, z!) + 0.05);
}

beforeEach(async () => {
	await page.viewport(1024, 768);
});

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
	document.documentElement.classList.remove("system");
	for (let name of Object.keys(PALETTE)) document.documentElement.style.removeProperty(name);
	await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

describe("ViewOptions", () => {
	test("opens from a Display trigger as a labelled dialog", () => {
		mount("/monitors");
		let trigger = document.querySelector('[data-slot="view-options-trigger"]')!;
		let popover = document.getElementById("monitors-view-popover")!;

		expect(trigger.getAttribute("commandfor")).toBe("monitors-view-popover");
		expect(trigger.textContent).toBe("Display");
		expect(popover.getAttribute("role")).toBe("dialog");
		expect(popover.getAttribute("aria-label")).toBe("Display");
	});

	test("submits each field's default while the URL names none, carrying the page's other parameters", () => {
		let form = mount("/monitors?state=active&status=down&page=3");

		expect(form.method).toBe("get");
		expect(sent(form)).toEqual([
			["layout", "table"],
			["group", "none"],
			["order", "name"],
			["density", "compact"],
			["props", ""],
			["props", "status"],
			["props", "uptime"],
			["state", "active"],
			["status", "down"],
		]);
	});

	test("shows the values the URL holds, ignoring one that names no option", () => {
		let form = mount(
			"/monitors?layout=grid&group=region&order=bogus&density=comfortable&props=&props=region",
		);
		let values = new URLSearchParams(sent(form));

		expect(values.get("layout")).toBe("grid");
		expect(values.get("group")).toBe("region");
		expect(values.get("order")).toBe("name");
		expect(values.get("density")).toBe("comfortable");
		expect(values.getAll("props")).toEqual(["", "region"]);
	});

	test("keeps every property off once the URL says so", () => {
		let form = mount("/monitors?props=");

		expect(new URLSearchParams(sent(form)).getAll("props")).toEqual([""]);
	});

	test("moves between layouts with the arrow keys and toggles a property with Space", async () => {
		let form = mount("/monitors");
		form.querySelector<HTMLInputElement>('input[name="layout"][value="table"]')!.focus();

		await userEvent.keyboard("{ArrowRight}");
		let region = form.querySelector<HTMLInputElement>('input[name="props"][value="region"]')!;
		region.focus();
		await userEvent.keyboard("[Space]");

		let values = new URLSearchParams(sent(form));
		expect(values.get("layout")).toBe("grid");
		expect(values.getAll("props")).toEqual(["", "status", "uptime", "region"]);
		expect(region.closest("label")!.matches(":has(input:checked)")).toBe(true);
	});

	for (let mode of ["light", "dark"] as const) {
		test(`draws the chosen layout apart from the track and the rest in ${mode}`, async () => {
			for (let [name, value] of Object.entries(PALETTE)) {
				document.documentElement.style.setProperty(name, value);
			}
			document.documentElement.classList.add("system");
			await cdp().send("Emulation.setEmulatedMedia", {
				features: [{ name: "prefers-color-scheme", value: mode }],
			});
			let form = mount("/monitors?layout=grid");
			let chosen = form.querySelector('input[value="grid"]')!.closest("label")!;
			let track = getComputedStyle(chosen.parentElement!).backgroundColor;
			let selected = getComputedStyle(chosen);
			let resting = getComputedStyle(form.querySelector('input[value="list"]')!.closest("label")!);
			let drawn = selected.borderTopStyle !== "none" && parseFloat(selected.borderTopWidth) > 0;

			expect(
				Math.max(
					contrast(selected.backgroundColor, track),
					drawn ? contrast(selected.borderTopColor, track) : 1,
				),
			).toBeGreaterThanOrEqual(3);
			expect(selected.backgroundColor).not.toBe(resting.backgroundColor);
			expect(Number(selected.fontWeight)).toBeGreaterThan(Number(resting.fontWeight));
		});
	}

	test("lists a select's choices in the package's rows, over a popover that stays open", async () => {
		let form = mount("https://app.test/monitors");
		let select = form.querySelector<HTMLSelectElement>('select[name="group"]')!;
		await userEvent.click(select);
		await expect.poll(() => select.matches(":open")).toBe(true);

		expect(getComputedStyle(select.options[1]!).paddingInlineStart).toBe("12px");
		await userEvent.keyboard("{ArrowDown}{Enter}");

		await expect.poll(() => select.matches(":open")).toBe(false);
		expect(select.value).toBe("status");
		expect(form.querySelector("[popover]")!.matches(":popover-open")).toBe(true);
	});

	test("posts the same fields to the default endpoint from Set as default", () => {
		let form = mount("/monitors?layout=grid");
		let button = form.querySelector<HTMLButtonElement>('[data-slot="view-options-default"]')!;

		expect(button.type).toBe("submit");
		expect(button.formMethod).toBe("post");
		expect(button.getAttribute("formaction")).toBe("/settings/views/monitors");
		expect(new URLSearchParams(sent(form, button)).get("layout")).toBe("grid");
	});

	test("submits into the frame it names", () => {
		mounted = render(
			<ViewOptions id="framed-view" url="/monitors" target="monitors">
				<Density />
			</ViewOptions>,
		);

		expect(mounted.container.querySelector("form")!.getAttribute("data-rmx-target")).toBe(
			"monitors",
		);
	});

	test("draws the fields in place when inline, for a menu that has its own trigger", () => {
		mounted = render(
			<ViewOptions
				id="inline-view"
				url="/monitors?status=down&density=comfortable"
				aria-label="Display"
			>
				<Density />
			</ViewOptions>,
		);
		let host = mounted.container;
		let form = host.querySelector<HTMLFormElement>('form[data-slot="view-options"]')!;

		expect(host.querySelector('[data-slot="view-options-trigger"]')).toBeNull();
		expect(document.getElementById("inline-view-popover")).toBeNull();
		expect(form.getBoundingClientRect().height).toBeGreaterThan(0);
		expect(form.getAttribute("aria-label")).toBe("Display");
		expect(sent(form)).toEqual([
			["density", "comfortable"],
			["status", "down"],
		]);
		let group = form.querySelector('[data-slot="view-options-segmented"]')!;
		expect(document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent).toBe(
			"Density",
		);
	});

	test("fits a 320px viewport", async () => {
		await page.viewport(320, 700);
		mount("/monitors");
		let box = document.getElementById("monitors-view-popover")!.getBoundingClientRect();

		expect(box.left).toBeGreaterThanOrEqual(0);
		expect(box.right).toBeLessThanOrEqual(320);
	});
});

describe("ViewOptions parts", () => {
	test("carries every parameter through a form holding no field", () => {
		mounted = render(<ViewOptions id="empty" url="/monitors?a=1&b=2" aria-label="Display" />);

		expect(sent(mounted.container.querySelector("form")!)).toEqual([
			["a", "1"],
			["b", "2"],
		]);
	});

	test("draws an option alone as a plain option with no form around it", () => {
		mounted = render(
			<select>
				<ViewOptions.Option value="x">X</ViewOptions.Option>
			</select>,
		);

		expect(mounted.container.querySelector("option")?.value).toBe("x");
	});
});
