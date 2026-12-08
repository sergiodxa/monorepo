/**
 * Renders `PackageSavings` in a real browser: every part's separate price is struck through and
 * led by hidden words, the bundled price and the saving badge read beside the struck total, the
 * summary moves beside the parts when wide, and the bundle fits 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { PackageSavings } from "./package-savings.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Props {@link Part} reads. */
interface PartProps {
	kind: PackageSavings.Kind;
	label: string;
	detail: string;
	price: string;
}

/**
 * One part of the bundle with its label, detail and struck price.
 *
 * @param handle Runtime handle carrying the part's kind and words.
 * @returns The render function producing the part.
 */
function Part(handle: Handle<PartProps>) {
	return () => (
		<PackageSavings.Part kind={handle.props.kind}>
			<PackageSavings.PartLabel>{handle.props.label}</PackageSavings.PartLabel>
			<PackageSavings.PartDetail>{handle.props.detail}</PackageSavings.PartDetail>
			<PackageSavings.Separate>{handle.props.price}</PackageSavings.Separate>
		</PackageSavings.Part>
	);
}

/** Mounts a flight, stay and car bundle `width` pixels wide and returns its section. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<PackageSavings separateLabel="Booked separately">
			<PackageSavings.Title>Flight + Hotel + Car</PackageSavings.Title>
			<PackageSavings.Parts>
				<Part
					kind="flight"
					label="Return flights MRW ⇄ VLS"
					detail="Larkwing Air · Economy"
					price="$684"
				/>
				<Part
					kind="stay"
					label="5 nights at Hotel Saltmarsh"
					detail="Double room · breakfast"
					price="$824"
				/>
				<Part kind="car" label="Compact car, 5 days" detail="Tallow Rent" price="$190" />
			</PackageSavings.Parts>
			<PackageSavings.Bundle>
				<PackageSavings.BundleLabel>Package price</PackageSavings.BundleLabel>
				<PackageSavings.Savings>You save $212</PackageSavings.Savings>
				<PackageSavings.Total>
					<PackageSavings.Separate>$1,698</PackageSavings.Separate>
					<PackageSavings.Amount>$1,486</PackageSavings.Amount>
				</PackageSavings.Total>
				<PackageSavings.BundleDetail>2 travellers · taxes included</PackageSavings.BundleDetail>
				<PackageSavings.Action>
					<button type="button">Book package</button>
				</PackageSavings.Action>
			</PackageSavings.Bundle>
		</PackageSavings>,
		{ container: host },
	);
	return host.querySelector("section")!;
}

describe("PackageSavings", () => {
	test("strikes every separate price through and leads it with hidden words", () => {
		let section = mount(640);
		let parts = [...section.querySelectorAll("[data-slot=package-savings-part]")];
		expect(parts.map((part) => part.querySelector("s")?.lastChild?.textContent)).toEqual([
			"$684",
			"$824",
			"$190",
		]);
		expect(parts[0]!.textContent).toContain("Booked separately: $684");
		expect(getComputedStyle(parts[0]!.querySelector("s")!).textDecorationLine).toBe("line-through");
	});

	test("reads the struck total, the bundled price and the saving together", () => {
		let section = mount(640);
		let bundle = section.querySelector("[data-slot=package-savings-bundle]")!;
		expect(bundle.querySelector("s")?.textContent).toBe("Booked separately: $1,698");
		expect(bundle.querySelector("output")?.textContent).toBe("$1,486");
		expect(bundle.querySelector("[data-slot=package-savings-badge]")?.textContent).toBe(
			"You save $212",
		);
	});

	test("hides each part's icon from assistive technology", () => {
		let section = mount(640);
		for (let part of section.querySelectorAll("[data-slot=package-savings-part]")) {
			expect(part.querySelector("svg")?.closest("[aria-hidden=true]")).not.toBeNull();
		}
	});

	test("puts the bundle under the parts when narrow and beside them when wide", () => {
		let narrow = mount(380);
		let parts = narrow.querySelector("[data-slot=package-savings-parts]")!.getBoundingClientRect();
		let bundle = narrow
			.querySelector("[data-slot=package-savings-bundle]")!
			.getBoundingClientRect();
		expect(bundle.top).toBeGreaterThanOrEqual(parts.bottom);
		mounted?.cleanup();
		document.body.replaceChildren();

		let wide = mount(720);
		parts = wide.querySelector("[data-slot=package-savings-parts]")!.getBoundingClientRect();
		bundle = wide.querySelector("[data-slot=package-savings-bundle]")!.getBoundingClientRect();
		expect(bundle.left).toBeGreaterThanOrEqual(parts.right);
	});

	test("fits a 320px column without overflowing", () => {
		let section = mount(320);
		expect(section.scrollWidth).toBeLessThanOrEqual(320);
		let right = section.getBoundingClientRect().right + 0.5;
		for (let part of section.querySelectorAll("[data-slot]")) {
			expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right);
		}
	});

	test("centres a part's label and price on its icon when the detail is left out", () => {
		let host = document.createElement("div");
		host.style.width = "400px";
		document.body.appendChild(host);
		mounted = render(
			<ul>
				<PackageSavings.Part kind="car">
					<PackageSavings.PartIcon>
						<svg data-custom="" />
					</PackageSavings.PartIcon>
					<PackageSavings.PartLabel>Car</PackageSavings.PartLabel>
					<PackageSavings.Separate>$190</PackageSavings.Separate>
				</PackageSavings.Part>
			</ul>,
			{ container: host },
		);
		let part = host.querySelector("[data-slot=package-savings-part]")!;
		let own = part.firstElementChild as HTMLElement;
		expect(getComputedStyle(own).display).toBe("none");
		let icon = part.querySelector("[data-slot=package-savings-part-icon]")!.getBoundingClientRect();
		let label = part
			.querySelector("[data-slot=package-savings-part-label]")!
			.getBoundingClientRect();
		let middle = (rect: DOMRect) => rect.top + rect.height / 2;
		expect(Math.abs(middle(icon) - middle(label))).toBeLessThan(1);
		expect(part.querySelector("s")?.textContent).toBe("$190");
	});

	test("sets the bundle beside the parts' first line when the title is left out", () => {
		let host = document.createElement("div");
		host.style.width = "720px";
		document.body.appendChild(host);
		mounted = render(
			<PackageSavings>
				<PackageSavings.Parts>
					<Part kind="stay" label="Stay" detail="2 nights" price="$300" />
				</PackageSavings.Parts>
				<PackageSavings.Bundle>
					<PackageSavings.Savings>You save $20</PackageSavings.Savings>
				</PackageSavings.Bundle>
			</PackageSavings>,
			{ container: host },
		);
		let parts = host.querySelector("[data-slot=package-savings-parts]")!.getBoundingClientRect();
		let bundle = host.querySelector("[data-slot=package-savings-bundle]")!.getBoundingClientRect();
		expect(bundle.top).toBe(parts.top);
		expect(bundle.left).toBeGreaterThan(parts.right);
	});
});
