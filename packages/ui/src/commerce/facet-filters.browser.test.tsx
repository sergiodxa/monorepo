/**
 * Holds the facet filters to their contract in a real browser: one GET form carrying the
 * kept fields and no blank ones, rows whose empty values disable unless checked, a switch posting `1`, applied
 * chips that vanish when none apply, and a form that submits itself on change once live.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { rightToLeft } from "../test/direction.js";

import { FacetFilters } from "./facet-filters.js";

import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts a filter form with every kind of row and returns it. */
function mount(): HTMLFormElement {
	mounted = render(
		<FacetFilters action="/shop" keep={{ q: "dune", sort: "new" }}>
			<FacetFilters.Group>
				<FacetFilters.Title>Colour</FacetFilters.Title>
				<FacetFilters.Options>
					<FacetFilters.Check name="colour" value="blue" count={12} swatch="#3b6fd8">
						Blue
					</FacetFilters.Check>
					<FacetFilters.Check name="colour" value="red" count={0}>
						Red
					</FacetFilters.Check>
					<FacetFilters.Check name="colour" value="green" count={0} checked>
						Green
					</FacetFilters.Check>
				</FacetFilters.Options>
			</FacetFilters.Group>
			<FacetFilters.Group open={false}>
				<FacetFilters.Title>Availability</FacetFilters.Title>
				<FacetFilters.Options>
					<FacetFilters.Toggle name="in_stock" count={84} checked>
						In stock
					</FacetFilters.Toggle>
				</FacetFilters.Options>
			</FacetFilters.Group>
			<FacetFilters.Group>
				<FacetFilters.Title>Price</FacetFilters.Title>
				<FacetFilters.Options>
					<FacetFilters.Range>
						<FacetFilters.Bound name="min" value={20} prefix="$">
							Min
						</FacetFilters.Bound>
						<FacetFilters.Bound name="max" value={null} prefix="$">
							Max
						</FacetFilters.Bound>
						<FacetFilters.Buckets>
							<FacetFilters.Bucket href="?max=25" count={4}>
								Under $25
							</FacetFilters.Bucket>
							<FacetFilters.Bucket href="?min=25&max=50" count={9} selected>
								$25 to $50
							</FacetFilters.Bucket>
						</FacetFilters.Buckets>
					</FacetFilters.Range>
				</FacetFilters.Options>
			</FacetFilters.Group>
			<FacetFilters.Apply>Apply</FacetFilters.Apply>
		</FacetFilters>,
	);
	return mounted.container.querySelector("form")!;
}

/** What the form would submit, as query pairs. */
function submitted(form: HTMLFormElement): string[][] {
	return [...new FormData(form).entries()].map(([key, value]) => [key, String(value)]);
}

describe("FacetFilters", () => {
	test("is a GET form carrying the kept fields and every checked value, without blank range ends", () => {
		let form = mount();
		expect(form.getAttribute("method")).toBe("get");
		expect(form.getAttribute("action")).toBe("/shop");
		expect(submitted(form)).toEqual([
			["q", "dune"],
			["sort", "new"],
			["colour", "green"],
			["in_stock", "1"],
			["min", "20"],
		]);
	});

	test("disables an empty value unless it is checked, and mutes both", () => {
		let form = mount();
		let red = form.querySelector<HTMLInputElement>('input[value="red"]')!;
		let green = form.querySelector<HTMLInputElement>('input[value="green"]')!;
		expect(red.disabled).toBe(true);
		expect(green.disabled).toBe(false);
		expect(green.closest("label")!.hasAttribute("data-empty")).toBe(true);
		let count = form.querySelector('[data-slot="facet-filters-count"]')!;
		expect(getComputedStyle(count).fontVariantNumeric).toBe("tabular-nums");
	});

	test("opens groups by default and closes one asked to", () => {
		let form = mount();
		let groups = [...form.querySelectorAll("details")];
		expect(groups.map((group) => group.open)).toEqual([true, false, true]);
	});

	test("marks the selected price bucket", () => {
		let form = mount();
		let selected = form.querySelector('[data-slot="facet-filters-bucket"][aria-current="true"]')!;
		expect(selected.getAttribute("href")).toBe("?min=25&max=50");
	});

	test("sets the range's bounds side by side over its buckets", () => {
		let form = mount();
		let [min, max] = [...form.querySelectorAll('[data-slot="facet-filters-bound"]')];
		let buckets = form.querySelector('[data-slot="facet-filters-buckets"]')!;
		expect(min!.getBoundingClientRect().top).toBe(max!.getBoundingClientRect().top);
		expect(buckets.getBoundingClientRect().top).toBeGreaterThan(
			min!.getBoundingClientRect().bottom,
		);
	});

	test("hides Apply and submits on change once live, leaving keystrokes alone", async () => {
		let form = mount();
		let submits = 0;
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			submits++;
		});
		let apply = form.querySelector<HTMLButtonElement>('[data-slot="facet-filters-apply"]')!;
		expect(apply.hidden).toBe(true);
		let blue = form.querySelector<HTMLInputElement>('input[value="blue"]')!;
		blue.click();
		expect(submits).toBe(1);
		let min = form.querySelector<HTMLInputElement>('input[name="min"]')!;
		min.value = "30";
		min.dispatchEvent(new Event("input", { bubbles: true }));
		expect(submits).toBe(1);
		min.dispatchEvent(new Event("change", { bubbles: true }));
		expect(submits).toBe(2);
	});
});

describe("FacetFilters.Applied", () => {
	test("draws each chip as a link and a Clear all link", () => {
		mounted = render(
			<FacetFilters.Applied aria-label="Applied filters">
				<FacetFilters.Chip href="/shop?colour=red">Blue</FacetFilters.Chip>
				<FacetFilters.Chip href="/shop?colour=blue&colour=red">In stock</FacetFilters.Chip>
				<FacetFilters.Clear href="/shop">Clear all</FacetFilters.Clear>
			</FacetFilters.Applied>,
		);
		let row = mounted.container.querySelector('[data-slot="facet-filters-applied"]')!;
		expect(row.getAttribute("aria-label")).toBe("Applied filters");
		expect([...row.querySelectorAll("a")].map((link) => link.textContent)).toEqual([
			"Blue",
			"In stock",
			"Clear all",
		]);
	});

	test("draws a chip alone, without a Clear link", () => {
		mounted = render(
			<FacetFilters.Applied aria-label="Applied filters">
				<FacetFilters.Chip href="/shop">Blue</FacetFilters.Chip>
			</FacetFilters.Applied>,
		);
		expect(mounted.container.querySelector('[data-slot="facet-filters-clear"]')).toBeNull();
		expect(mounted.container.querySelectorAll("li")).toHaveLength(1);
	});
});

describe("FacetFilters.Toggle right to left", () => {
	test("slides a checked toggle's thumb to the left end of its track", () => {
		rightToLeft();
		let toggle = mount().querySelector<HTMLInputElement>('input[name="in_stock"]')!;
		toggle.closest("details")!.open = true;

		expect(getComputedStyle(toggle, "::before").translate).toBe("-14px");
	});
});
