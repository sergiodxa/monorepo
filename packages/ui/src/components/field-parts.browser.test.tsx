/**
 * Checks the parts every labeled field composes in a real browser: each part wires itself
 * to the control through the ids its field generates, the field lays out whichever parts it
 * is given with no empty element for a missing one, and a part renders alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ColorField } from "../color/color-field.js";

import { DateField } from "./date-field.js";
import { DateRangePicker } from "./date-range-picker.js";
import { Form } from "./form.js";
import { TextField } from "./text-field.js";
import { TimeField } from "./time-field.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a fresh host and returns the host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** The `data-field-part` markers of the host's field, in document order. */
function order(host: HTMLElement): string[] {
	return [...host.querySelectorAll<HTMLElement>("[data-field-part], input")].map(
		(element) => element.dataset.fieldPart ?? "control",
	);
}

describe("TextField parts", () => {
	test("ties the label, description and error to the control", () => {
		let host = mount(
			<TextField name="username">
				<TextField.Label>Username</TextField.Label>
				<TextField.Description>3 to 20 characters.</TextField.Description>
				<TextField.Error>Too short.</TextField.Error>
			</TextField>,
		);
		let input = host.querySelector("input")!;
		let label = host.querySelector("label")!;
		let description = host.querySelector('[data-slot="text-field-description"]')!;
		let error = host.querySelector('[data-slot="text-field-error"]')!;

		expect(label.htmlFor).toBe(input.id);
		expect(input.labels?.[0]?.textContent).toBe("Username");
		expect(input.getAttribute("aria-describedby")).toBe(`${description.id} ${error.id}`);
		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(order(host)).toEqual(["label", "control", "description", "error"]);
	});

	test("keeps the caller's order for the parts after the control", () => {
		let host = mount(
			<TextField name="username">
				<TextField.Error>Too short.</TextField.Error>
				<TextField.Label>Username</TextField.Label>
				<TextField.Description>3 to 20 characters.</TextField.Description>
			</TextField>,
		);

		expect(order(host)).toEqual(["error", "label", "control", "description"]);
	});

	test("renders only the control and the parts it is given", () => {
		let host = mount(
			<TextField name="username" aria-label="Username">
				{null}
			</TextField>,
		);
		let field = host.querySelector('[data-slot="text-field"]')!;
		let input = host.querySelector("input")!;

		expect(field.children).toHaveLength(1);
		expect(input.hasAttribute("aria-describedby")).toBe(false);
		expect(input.hasAttribute("aria-invalid")).toBe(false);
	});

	test("finds parts written in a fragment", () => {
		let host = mount(
			<TextField name="username">
				<>
					<TextField.Label>Username</TextField.Label>
					<TextField.Description>Shown on your profile.</TextField.Description>
				</>
			</TextField>,
		);
		let input = host.querySelector("input")!;

		expect(input.getAttribute("aria-describedby")).toBe(
			host.querySelector('[data-field-part="description"]')!.id,
		);
	});

	test("shows the Form's issue for its name with no Error written", () => {
		let host = mount(
			<Form method="post" issues={[{ message: "Enter a valid email", path: ["email"] }]}>
				<TextField name="email">
					<TextField.Label>Email</TextField.Label>
				</TextField>
			</Form>,
		);
		let input = host.querySelector("input")!;
		let error = host.querySelector('[data-field-part="error"]')!;

		expect(error.textContent).toBe("Enter a valid email");
		expect(input.getAttribute("aria-describedby")).toBe(error.id);
		expect(input.getAttribute("aria-invalid")).toBe("true");
	});

	test("places the Form's issue where an empty Error is written", () => {
		let host = mount(
			<Form method="post" issues={[{ message: "Enter a valid email", path: ["email"] }]}>
				<TextField name="email">
					<TextField.Error />
					<TextField.Label>Email</TextField.Label>
				</TextField>
			</Form>,
		);

		expect(order(host)).toEqual(["error", "label", "control"]);
		expect(host.querySelector('[data-field-part="error"]')!.textContent).toBe(
			"Enter a valid email",
		);
	});

	test("renders an empty Error as nothing outside a Form", () => {
		let host = mount(
			<TextField name="email">
				<TextField.Label>Email</TextField.Label>
				<TextField.Error>{undefined}</TextField.Error>
			</TextField>,
		);

		expect(host.querySelector('[data-field-part="error"]')).toBeNull();
		expect(host.querySelector("input")!.hasAttribute("aria-invalid")).toBe(false);
	});

	test("renders an empty Description or Prefix as nothing, wiring no id", () => {
		let host = mount(
			<TextField name="email">
				<TextField.Label>Email</TextField.Label>
				<TextField.Prefix>{undefined}</TextField.Prefix>
				<TextField.Description>{undefined}</TextField.Description>
			</TextField>,
		);
		let input = host.querySelector("input")!;

		expect(order(host)).toEqual(["label", "control"]);
		expect(input.parentElement!.dataset.slot).toBe("text-field");
		expect(input.hasAttribute("aria-describedby")).toBe(false);
		expect(input.hasAttribute("aria-labelledby")).toBe(false);
	});

	test("draws a part alone with no field around it", () => {
		let host = mount(
			<div>
				<TextField.Label>Alone</TextField.Label>
				<TextField.Description>Still styled.</TextField.Description>
			</div>,
		);

		expect(host.querySelector('[data-slot="field-label"]')!.textContent).toBe("Alone");
		expect(host.querySelector('[data-slot="field-description"]')!.textContent).toBe(
			"Still styled.",
		);
	});
});

describe("the other fields share the parts", () => {
	test("DateField, TimeField and ColorField wire their label and description", () => {
		let host = mount(
			<div>
				<DateField name="day">
					<DateField.Label>Day</DateField.Label>
					<DateField.Description>Any weekday.</DateField.Description>
				</DateField>
				<TimeField name="time">
					<TimeField.Label>Time</TimeField.Label>
					<TimeField.Description>In your time zone.</TimeField.Description>
				</TimeField>
				<ColorField name="accent" defaultValue="#3b82f6">
					<ColorField.Label>Accent</ColorField.Label>
					<ColorField.Description>Used for links.</ColorField.Description>
				</ColorField>
			</div>,
		);

		for (let input of host.querySelectorAll("input")) {
			let field = input.closest("[data-field-part], [data-slot$='-field']")!;
			let description = field.querySelector('[data-field-part="description"]')!;
			expect(input.labels?.length).toBe(1);
			expect(input.getAttribute("aria-describedby")).toBe(description.id);
		}
		expect(host.querySelector('[data-slot="color-field"] [data-slot="swatch"]')).not.toBeNull();
	});
});

describe("DateRangePicker", () => {
	test("lays two fields side by side as one group in the split layout", () => {
		let host = mount(
			<DateRangePicker layout="split">
				<DateField name="checkIn">
					<DateField.Label>Check in</DateField.Label>
				</DateField>
				<DateField name="checkOut">
					<DateField.Label>Check out</DateField.Label>
				</DateField>
			</DateRangePicker>,
		);
		let root = host.querySelector<HTMLElement>('[data-slot="date-range-picker"]')!;
		let [start, end] = root.querySelectorAll<HTMLElement>('[data-slot="date-field"]');

		expect(root.getAttribute("role")).toBe("group");
		expect(start!.getBoundingClientRect().top).toBe(end!.getBoundingClientRect().top);
		expect(start!.getBoundingClientRect().right).toBeLessThan(end!.getBoundingClientRect().left);
	});
});
