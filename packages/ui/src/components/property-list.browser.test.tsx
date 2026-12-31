/**
 * Lays PropertyList out in a real browser: the label column holds one width down every
 * row and stacks in a narrow container, an empty value reads its name, the edit popover
 * opens under its own row or gives way to the app's, and tiles go two-up only where they fit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { PropertyList } from "./property-list.js";

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 480): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** Props {@link Row} reads. */
interface RowProps {
	label: string;
	children?: RemixNode;
}

/** One plain label and value, the shape most rows here take. */
function Row(handle: Handle<RowProps>) {
	return () => (
		<PropertyList.Item>
			<PropertyList.Label>{handle.props.label}</PropertyList.Label>
			<PropertyList.Value>{handle.props.children}</PropertyList.Value>
		</PropertyList.Item>
	);
}

/** Props {@link EditRow} reads. */
interface EditRowProps {
	label: string;
	children: RemixNode;
}

/** A reviewers row whose value opens a small picker. */
function EditRow(handle: Handle<EditRowProps>) {
	return () => (
		<PropertyList.Item>
			<PropertyList.Label>{handle.props.label}</PropertyList.Label>
			<PropertyList.Value>
				<PropertyList.Edit popovertarget="edit-reviewers" label="Edit reviewers">
					{handle.props.children}
				</PropertyList.Edit>
				<PropertyList.Popover id="edit-reviewers" aria-label="Edit reviewers">
					<p>Picker</p>
				</PropertyList.Popover>
			</PropertyList.Value>
		</PropertyList.Item>
	);
}

/** A monitor's properties, one of them editable and one of them empty. */
function Monitor() {
	return () => (
		<PropertyList>
			<Row label="Status">Up</Row>
			<Row label="Region">Frankfurt, São Paulo and Singapore</Row>
			<Row label="Reviewers">
				<PropertyList.Empty>No reviews</PropertyList.Empty>
			</Row>
			<PropertyList.Item>
				<PropertyList.Label>Owner</PropertyList.Label>
				<PropertyList.Value>
					<PropertyList.Edit popovertarget="edit-owner" label="Edit owner">
						Ana Souza
					</PropertyList.Edit>
					<PropertyList.Popover id="edit-owner" aria-label="Edit owner">
						<form>
							<label>
								<input type="radio" name="owner" value="ana" /> Ana
							</label>
						</form>
					</PropertyList.Popover>
				</PropertyList.Value>
			</PropertyList.Item>
		</PropertyList>
	);
}

/** The value cells, in source order. */
function values(host: HTMLElement): HTMLElement[] {
	return [...host.querySelectorAll<HTMLElement>("dd")];
}

beforeEach(async () => {
	await page.viewport(1280, 800);
});

afterEach(() => {
	document.body.replaceChildren();
});

describe("PropertyList", () => {
	test("fills a flex row it sits in, though it measures its own width", () => {
		let host = mount(<Monitor />);
		host.style.display = "flex";

		expect(host.querySelector("dl")!.getBoundingClientRect().width).toBeCloseTo(480, 0);
	});

	test("pairs each label and value in a description list", () => {
		let host = mount(<Monitor />);
		let list = host.querySelector("dl")!;

		expect(list.querySelectorAll(":scope > div > dt")).toHaveLength(4);
		expect(list.querySelectorAll(":scope > div > dd")).toHaveLength(4);
	});

	test("starts every value at the same inline offset beside a fixed label column", () => {
		let host = mount(<Monitor />);
		let lefts = values(host).map((dd) => Math.round(dd.getBoundingClientRect().left));
		let label = host.querySelector("dt")!.getBoundingClientRect();
		let row = host.querySelector("dt")!.parentElement!.getBoundingClientRect();

		expect(new Set(lefts).size).toBe(1);
		expect(label.width).toBeCloseTo(144, 0);
		expect(lefts[0]! - row.left).toBeCloseTo(144 + 16, 0);
	});

	test("stacks each label above its value in a narrow container", () => {
		let host = mount(<Monitor />, 300);
		let label = host.querySelector("dt")!.getBoundingClientRect();
		let value = host.querySelector("dd")!.getBoundingClientRect();

		expect(value.top).toBeGreaterThanOrEqual(label.bottom - 1);
		expect(value.left).toBeCloseTo(label.left, 0);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});

	test("names an empty value in muted words", () => {
		let host = mount(<Monitor />);
		let empty = host.querySelector('[data-slot="property-empty"]')!;

		expect(empty.textContent).toBe("No reviews");
		expect(empty.closest("dd")?.previousElementSibling?.textContent).toBe("Reviewers");
	});

	test("falls back to an em dash for an empty value with no name", () => {
		let host = mount(
			<PropertyList>
				<Row label="Last check">{null}</Row>
			</PropertyList>,
		);

		expect(host.querySelector("dd")?.textContent).toBe("—");
	});

	test("opens the edit popover anchored under its own row", async () => {
		let host = mount(<Monitor />);
		let button = host.querySelector<HTMLButtonElement>('[data-slot="property-edit"]')!;
		let popover = host.querySelector<HTMLElement>("#edit-owner")!;

		expect(button.getAttribute("popovertarget")).toBe("edit-owner");
		expect(button.textContent).toContain("Edit owner: Ana Souza");

		await userEvent.click(button);
		expect(popover.matches(":popover-open")).toBe(true);

		let anchor = button.getBoundingClientRect();
		let box = popover.getBoundingClientRect();
		expect(box.top).toBeGreaterThanOrEqual(anchor.bottom);
		expect(box.top - anchor.bottom).toBeLessThan(12);
		expect(box.left).toBeCloseTo(anchor.left, 0);
		expect(popover.getAttribute("aria-label")).toBe("Edit owner");
	});

	test("opens the app's own popover from the edit button", async () => {
		let host = mount(
			<PropertyList>
				<PropertyList.Item>
					<PropertyList.Label>Labels</PropertyList.Label>
					<PropertyList.Value>
						<PropertyList.Edit popovertarget="edit-labels" label="Edit labels">
							bug
						</PropertyList.Edit>
						<div id="edit-labels" popover="auto" data-slot="app-picker">
							Picker
						</div>
					</PropertyList.Value>
				</PropertyList.Item>
			</PropertyList>,
		);
		let button = host.querySelector<HTMLButtonElement>('[data-slot="property-edit"]')!;
		let picker = host.querySelector<HTMLElement>('[data-slot="app-picker"]')!;

		expect(host.querySelector('[data-slot="property-popover"]')).toBeNull();
		await userEvent.click(button);
		expect(picker.matches(":popover-open")).toBe(true);
	});

	test("keeps an editable value's chevron on its first row when the value runs to several", () => {
		let host = mount(
			<PropertyList>
				<EditRow label="Reviewers">
					<span style={{ display: "grid", gap: "0.5rem" }}>
						{["Kenji", "Mara", "Tobias", "Inés"].map((name) => (
							<span key={name} data-slot="reviewer" style={{ blockSize: "1.5rem" }}>
								{name}
							</span>
						))}
					</span>
				</EditRow>
			</PropertyList>,
		);
		let chevron = host.querySelector('[data-slot="property-edit"] svg')!.getBoundingClientRect();
		let first = host.querySelector('[data-slot="reviewer"]')!.getBoundingClientRect();

		expect(chevron.top + chevron.height / 2).toBeCloseTo(first.top + first.height / 2, 0);
	});

	test("keeps the chevron inside the button, on the value's first row, once the label stacks", () => {
		let host = mount(
			<PropertyList>
				<EditRow label="Reviewers">
					<span style={{ display: "grid", gap: "0.5rem" }}>
						<span data-slot="reviewer" style={{ blockSize: "1.5rem" }}>
							Kenji
						</span>
						<span style={{ blockSize: "1.5rem" }}>Mara</span>
					</span>
				</EditRow>
			</PropertyList>,
			300,
		);
		let chevron = host.querySelector('[data-slot="property-edit"] svg')!.getBoundingClientRect();
		let button = host.querySelector('[data-slot="property-edit"]')!.getBoundingClientRect();
		let first = host.querySelector('[data-slot="reviewer"]')!.getBoundingClientRect();

		expect(chevron.top).toBeGreaterThan(button.top);
		expect(chevron.right).toBeLessThan(button.right);
		expect(chevron.top + chevron.height / 2).toBeCloseTo(first.top + first.height / 2, 0);
	});

	test("centres the chevron on a single-row value", () => {
		let host = mount(<Monitor />);
		let button = host.querySelector('[data-slot="property-edit"]')!.getBoundingClientRect();
		let chevron = host.querySelector('[data-slot="property-edit"] svg')!.getBoundingClientRect();

		expect(chevron.top + chevron.height / 2).toBeCloseTo(button.top + button.height / 2, 0);
	});

	test("sets tiles two to a row only where two fit", () => {
		let tiles = (
			<PropertyList variant="tiles">
				<Row label="Uptime">99.98%</Row>
				<Row label="Response">212 ms</Row>
			</PropertyList>
		);
		let wide = mount(tiles, 480);
		let [first, second] = [...wide.querySelectorAll("dl > div")].map((tile) =>
			tile.getBoundingClientRect(),
		);
		expect(second!.top).toBeCloseTo(first!.top, 0);
		expect(second!.left).toBeGreaterThan(first!.right);

		document.body.replaceChildren();
		let narrow = mount(tiles, 280);
		let [top, bottom] = [...narrow.querySelectorAll("dl > div")].map((tile) =>
			tile.getBoundingClientRect(),
		);
		expect(bottom!.top).toBeGreaterThan(top!.bottom - 1);
	});

	test("draws a value alone with the rows variant's em dash", () => {
		let host = mount(<PropertyList.Value />);

		expect(host.querySelector('[data-slot="property-empty"]')?.textContent).toBe("—");
	});

	test("breaks a long unbroken value inside its column", () => {
		let host = mount(
			<PropertyList>
				<Row label="Email">{"maya.chen@".padEnd(80, "northwindlabs")}</Row>
			</PropertyList>,
			360,
		);
		let value = host.querySelector<HTMLElement>("dd")!;

		expect(value.scrollWidth).toBeLessThanOrEqual(value.clientWidth);
	});
});
