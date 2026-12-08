/**
 * Renders `SpecimenTray` and `Ruler` in a real browser: specimens keep their real relative
 * lengths against the tray's scale, a specimen longer than the scale spans two cells once two
 * fit, and the rule numbers its major ticks across its whole width.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Ruler, SpecimenTray } from "./specimen-tray.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** A tray scaled to 100 mm holding keys of 50, 100 and 150 mm. */
function tray() {
	return (
		<SpecimenTray scale={100} aria-label="Keys">
			{[50, 100, 150].map((size) => (
				<SpecimenTray.Compartment size={size}>
					<a href={`/keys/${size}`}>
						<SpecimenTray.Specimen>
							<div style="block-size: 10px" />
						</SpecimenTray.Specimen>
						<span>{size} mm</span>
					</a>
				</SpecimenTray.Compartment>
			))}
		</SpecimenTray>
	);
}

/** The rendered width of every specimen, in order. */
function specimenWidths(host: HTMLElement): number[] {
	return [...host.querySelectorAll("[data-slot=specimen-tray-specimen]")].map(
		(specimen) => specimen.getBoundingClientRect().width,
	);
}

describe("SpecimenTray", () => {
	test("renders a named list of compartments on felt", () => {
		let list = mount(tray(), 900).querySelector("ul")!;
		expect(list.getAttribute("aria-label")).toBe("Keys");
		expect(list.querySelectorAll(":scope > li")).toHaveLength(3);
		expect(getComputedStyle(list).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
	});

	test("draws each specimen at its share of one cell, so lengths compare", () => {
		let [half, whole, long] = specimenWidths(mount(tray(), 900));
		expect(whole! / half!).toBeCloseTo(2, 1);
		expect(long! / half!).toBeCloseTo(3, 1);
	});

	test("spans two cells for a specimen longer than the scale once two fit", () => {
		let host = mount(tray(), 900);
		let compartments = [...host.querySelectorAll("li")];
		expect(compartments[2]!.dataset.span).toBe("2");
		expect(compartments[2]!.getBoundingClientRect().width).toBeGreaterThan(
			compartments[0]!.getBoundingClientRect().width * 1.9,
		);
	});

	test("caps a long specimen at its one compartment on a phone, with no overflow", () => {
		let host = mount(tray(), 300);
		let list = host.querySelector("ul")!;
		expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
		let [half, whole, long] = specimenWidths(host);
		expect(whole! / half!).toBeCloseTo(2, 1);
		expect(long).toBeCloseTo(whole!, 0);
	});
});

describe("Ruler", () => {
	test("numbers every major tick across its width", () => {
		let ruler = mount(<Ruler length={64} />, 400).querySelector<HTMLElement>("[data-slot=ruler]")!;
		let numbers = [...ruler.querySelectorAll("[data-slot=ruler-number]")];
		expect(numbers.map((number) => number.textContent)).toEqual([
			"0",
			"10",
			"20",
			"30",
			"40",
			"50",
			"60",
		]);
		let start = ruler.getBoundingClientRect().left;
		let center = (element: Element) => {
			let box = element.getBoundingClientRect();
			return box.left + box.width / 2 - start;
		};
		expect(center(numbers[0]!)).toBeCloseTo(0, 0);
		expect(center(numbers[5]!)).toBeCloseTo((400 * 50) / 64, 0);
	});

	test("writes its numbers in the step's unit", () => {
		let ruler = mount(<Ruler length={30} step={0.1} />, 300);
		expect(
			[...ruler.querySelectorAll("[data-slot=ruler-number]")].map((n) => n.textContent),
		).toEqual(["0", "1", "2", "3"]);
	});

	test("is hidden from assistive technology unless it is labelled", () => {
		let host = mount(
			<div>
				<Ruler length={10} />
				<Ruler length={10} aria-label="One centimetre" />
			</div>,
			300,
		);
		let [hidden, labelled] = [...host.querySelectorAll("[data-slot=ruler]")];
		expect(hidden!.getAttribute("aria-hidden")).toBe("true");
		expect(labelled!.getAttribute("role")).toBe("img");
		expect(labelled!.hasAttribute("aria-hidden")).toBe(false);
	});
});
