/**
 * Lays a text field with a prefix or suffix out in a real browser: the addon and the
 * input share one border with rounding on the outer corners only, the addon describes
 * the input and focuses it when clicked, and the field's rings wrap the whole group.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Card } from "./card.js";
import { Group } from "./group.js";
import { Input } from "./input.js";
import { TextField } from "./text-field.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
	await page.viewport(1280, 800);
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 480): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	host.style.padding = "8px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** The parts of the one field rendered in `host`. */
function parts(host: HTMLElement) {
	let input = host.querySelector<HTMLInputElement>("input")!;
	let addons = [...host.querySelectorAll<HTMLElement>('[data-slot="group-text"]')];
	let group = input.parentElement!;
	return { input, addons, group };
}

/** Whether an element's computed outline is drawn. */
function hasOutline(element: Element): boolean {
	let style = getComputedStyle(element);
	return style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
}

describe("TextField with a prefix or suffix", () => {
	test("joins the prefix to the input as one bordered field, rounded on the outer corners only", () => {
		let host = mount(
			<TextField name="slug">
				<TextField.Label>Workspace URL</TextField.Label>
				<TextField.Prefix>pulse.dev/</TextField.Prefix>
			</TextField>,
		);
		let { input, addons } = parts(host);
		let [prefix] = addons;
		let prefixStyle = getComputedStyle(prefix!);
		let inputStyle = getComputedStyle(input);

		expect(addons).toHaveLength(1);
		expect(prefix!.textContent).toBe("pulse.dev/");
		expect(prefixStyle.borderTopWidth).toBe("1px");
		expect(
			Math.abs(prefix!.getBoundingClientRect().right - input.getBoundingClientRect().left),
		).toBeLessThanOrEqual(1);
		expect(prefix!.getBoundingClientRect().height).toBeCloseTo(
			input.getBoundingClientRect().height,
			0,
		);

		expect(Number.parseFloat(prefixStyle.borderStartStartRadius)).toBeGreaterThan(0);
		expect(Number.parseFloat(prefixStyle.borderEndStartRadius)).toBeGreaterThan(0);
		expect(prefixStyle.borderStartEndRadius).toBe("0px");
		expect(prefixStyle.borderEndEndRadius).toBe("0px");
		expect(inputStyle.borderStartStartRadius).toBe("0px");
		expect(inputStyle.borderEndStartRadius).toBe("0px");
		expect(Number.parseFloat(inputStyle.borderStartEndRadius)).toBeGreaterThan(0);
		expect(Number.parseFloat(inputStyle.borderEndEndRadius)).toBeGreaterThan(0);
	});

	test("rounds a suffix on its trailing corners and the input on its leading ones", () => {
		let host = mount(
			<TextField name="timeout" type="number">
				<TextField.Label>Timeout</TextField.Label>
				<TextField.Suffix>ms</TextField.Suffix>
			</TextField>,
		);
		let { input, addons } = parts(host);
		let [suffix] = addons;
		let suffixStyle = getComputedStyle(suffix!);
		let inputStyle = getComputedStyle(input);

		expect(
			Math.abs(input.getBoundingClientRect().right - suffix!.getBoundingClientRect().left),
		).toBeLessThanOrEqual(1);
		expect(suffixStyle.borderStartStartRadius).toBe("0px");
		expect(Number.parseFloat(suffixStyle.borderStartEndRadius)).toBeGreaterThan(0);
		expect(Number.parseFloat(inputStyle.borderStartStartRadius)).toBeGreaterThan(0);
		expect(inputStyle.borderStartEndRadius).toBe("0px");
	});

	test("describes the input with its addons and keeps its name to the label", () => {
		let host = mount(
			<TextField name="price">
				<TextField.Label>Price</TextField.Label>
				<TextField.Prefix>$</TextField.Prefix>
				<TextField.Suffix>USD</TextField.Suffix>
				<TextField.Description>Charged monthly.</TextField.Description>
			</TextField>,
		);
		let { input, addons } = parts(host);
		let describedBy = input.getAttribute("aria-describedby")!.split(" ");

		for (let addon of addons) expect(describedBy).toContain(addon.id);
		expect(describedBy).toHaveLength(3);
		let labelledBy = input.getAttribute("aria-labelledby")!;
		expect(document.getElementById(labelledBy)!.textContent).toBe("Price");
		for (let addon of addons) expect(addon.tabIndex).toBeLessThan(0);
	});

	test("focuses the input when the addon is clicked", async () => {
		let host = mount(
			<TextField name="slug">
				<TextField.Label>Workspace URL</TextField.Label>
				<TextField.Prefix>pulse.dev/</TextField.Prefix>
			</TextField>,
		);
		let { input, addons } = parts(host);

		await userEvent.click(addons[0]!);

		expect(document.activeElement).toBe(input);
	});

	test("draws the focus ring around the whole group, not the input", async () => {
		let host = mount(
			<TextField name="slug">
				<TextField.Label>Workspace URL</TextField.Label>
				<TextField.Prefix>pulse.dev/</TextField.Prefix>
			</TextField>,
		);
		let { input, group } = parts(host);

		await userEvent.click(input);

		expect(hasOutline(group)).toBe(true);
		expect(hasOutline(input)).toBe(false);
	});

	test("draws the invalid ring around the whole group, not the input", () => {
		let host = mount(
			<TextField name="slug">
				<TextField.Label>Workspace URL</TextField.Label>
				<TextField.Prefix>pulse.dev/</TextField.Prefix>
				<TextField.Error>Taken.</TextField.Error>
			</TextField>,
		);
		let { input, group, addons } = parts(host);

		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(hasOutline(group)).toBe(true);
		expect(hasOutline(input)).toBe(false);
		expect(getComputedStyle(addons[0]!).borderTopColor).toBe(
			getComputedStyle(input).borderTopColor,
		);
	});

	test("dims the addon with a disabled field", () => {
		let host = mount(
			<TextField name="amount" disabled>
				<TextField.Label>Amount</TextField.Label>
				<TextField.Prefix>$</TextField.Prefix>
			</TextField>,
		);
		let { addons } = parts(host);

		expect(Number(getComputedStyle(addons[0]!).opacity)).toBeLessThan(1);
	});

	test("shrinks the input and keeps a long addon on one line at 320px", async () => {
		await page.viewport(320, 640);
		let host = mount(
			<TextField name="subdomain">
				<TextField.Label>Subdomain</TextField.Label>
				<TextField.Suffix>.northwind.example.com</TextField.Suffix>
			</TextField>,
			304,
		);
		let { input, addons, group } = parts(host);
		let [suffix] = addons;

		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
		expect(group.getBoundingClientRect().right).toBeLessThanOrEqual(
			host.getBoundingClientRect().right,
		);
		expect(suffix!.getBoundingClientRect().height).toBeCloseTo(
			input.getBoundingClientRect().height,
			0,
		);
		expect(suffix!.scrollWidth).toBeLessThanOrEqual(suffix!.clientWidth);
	});
});

describe("Group.Text", () => {
	test("composes an addon onto an Input by hand", async () => {
		let host = mount(
			<Group>
				<Group.Text id="slug-prefix" htmlFor="slug">
					pulse.dev/
				</Group.Text>
				<Input id="slug" aria-label="Workspace URL" aria-describedby="slug-prefix" />
			</Group>,
		);
		let { input, addons, group } = parts(host);

		await userEvent.click(addons[0]!);

		expect(document.activeElement).toBe(input);
		expect(hasOutline(group)).toBe(true);
		expect(hasOutline(input)).toBe(false);
	});
});

describe("TextField with a reveal button", () => {
	/** Mounts a password field with the button inside a form that stays on the page. */
	async function mountReveal(width?: number) {
		let host = mount(
			<form action="javascript:void 0">
				<TextField type="password" name="password" defaultValue="correct horse battery">
					<TextField.Label>Password</TextField.Label>
					<TextField.Reveal aria-label="Show password" />
				</TextField>
			</form>,
			width,
		);
		let input = host.querySelector("input")!;
		let button = host.querySelector("button")!;
		await expect.poll(() => button.hidden).toBe(false);
		return { input, button, form: host.querySelector("form")! };
	}

	/** The icons drawn on the button. */
	function icons(button: HTMLElement) {
		return [...button.querySelectorAll("svg")].filter((icon) => icon.getClientRects().length > 0);
	}

	test("shows the password and hides it again, keeping what was typed", async () => {
		let { input, button } = await mountReveal();
		let [eye] = icons(button);
		expect(icons(button)).toHaveLength(1);
		expect(button.getAttribute("aria-pressed")).toBe("false");

		await userEvent.click(button);
		await expect.poll(() => button.getAttribute("aria-pressed")).toBe("true");
		expect(input.type).toBe("text");
		expect(input.value).toBe("correct horse battery");
		expect(icons(button)).toHaveLength(1);
		expect(icons(button)[0]).not.toBe(eye);

		await userEvent.click(button);
		await expect.poll(() => button.getAttribute("aria-pressed")).toBe("false");
		expect(input.type).toBe("password");
	});

	test("sits over the input's end, centred, in the room the text leaves for it", async () => {
		let { input, button } = await mountReveal(240);
		let field = input.getBoundingClientRect();
		let box = button.getBoundingClientRect();

		expect(box.right).toBeLessThan(field.right);
		expect(box.top + box.height / 2).toBeCloseTo(field.top + field.height / 2, 0);
		expect(field.right - Number.parseFloat(getComputedStyle(input).paddingInlineEnd)).toBeLessThan(
			box.left,
		);
	});

	test("hides the password as the form is sent", async () => {
		let { input, button, form } = await mountReveal();
		await userEvent.click(button);
		expect(input.type).toBe("text");

		form.addEventListener("submit", (event) => event.preventDefault());
		form.requestSubmit();

		expect(input.type).toBe("password");
		await expect.poll(() => button.getAttribute("aria-pressed")).toBe("false");
	});

	test("follows an input whose type something else changes", async () => {
		let { input, button } = await mountReveal();
		input.type = "text";
		await expect.poll(() => button.getAttribute("aria-pressed")).toBe("true");
	});
});

describe("field fill", () => {
	test.each(["light", "dark"])("stands apart from the card it sits in, in %s", (scheme) => {
		let host = mount(
			<div class={scheme}>
				<Card>
					<Input aria-label="Name" />
				</Card>
			</div>,
		);
		let card = getComputedStyle(host.querySelector("section")!).backgroundColor;

		expect(getComputedStyle(host.querySelector("input")!).backgroundColor).not.toBe(card);
	});
});
