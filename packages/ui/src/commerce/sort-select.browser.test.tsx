/**
 * Holds the sort select to its contract in a real browser: a labelled native select showing
 * the current order, which submits the form it names on change and hides its no-script button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Select } from "../components/select.js";

import { SortSelect } from "./sort-select.js";

import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** A sort row set to `value`, belonging to `form` when given. */
function Sort(handle: Handle<{ value: string; form?: string }>) {
	return () => (
		<SortSelect form={handle.props.form}>
			<SortSelect.Label>Sort by</SortSelect.Label>
			<SortSelect.Select name="sort">
				<Select.Option value="new" selected={handle.props.value === "new"}>
					Newest
				</Select.Option>
				<Select.Option value="price" selected={handle.props.value === "price"}>
					Price: low to high
				</Select.Option>
			</SortSelect.Select>
			<SortSelect.Submit />
		</SortSelect>
	);
}

describe("SortSelect", () => {
	test("labels a native select set to the current order", () => {
		mounted = render(<Sort value="price" />);
		let select = mounted.container.querySelector("select")!;
		expect(select.name).toBe("sort");
		expect(select.value).toBe("price");
		expect(select.labels[0]!.textContent).toBe("Sort by");
		expect(mounted.container.querySelector('[data-slot="sort-select-submit"]')!.textContent).toBe(
			"Apply",
		);
	});

	test("submits the form it names from outside it", async () => {
		mounted = render(
			<div>
				<form id="filters" method="get" action="/shop" />
				<Sort form="filters" value="new" />
			</div>,
		);
		let form = mounted.container.querySelector("form")!;
		let fields: string[][] = [];
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			fields = [...new FormData(form).entries()].map(([key, value]) => [key, String(value)]);
		});
		let button = mounted.container.querySelector<HTMLButtonElement>(
			'[data-slot="sort-select-submit"]',
		)!;
		expect(button.hidden).toBe(true);
		let select = mounted.container.querySelector("select")!;
		select.value = "price";
		select.dispatchEvent(new Event("change", { bubbles: true }));
		expect(fields).toEqual([["sort", "price"]]);
	});

	test("draws a select alone without a label or button", () => {
		mounted = render(
			<SortSelect>
				<SortSelect.Select name="sort">
					<Select.Option value="new">Newest</Select.Option>
				</SortSelect.Select>
			</SortSelect>,
		);
		expect(mounted.container.querySelector("label")).toBeNull();
		expect(mounted.container.querySelector("select")!.name).toBe("sort");
	});
});
