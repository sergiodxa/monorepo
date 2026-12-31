/**
 * Renders `CarOffer` in a real browser: the class and model head the card as a heading, each
 * spec chip pairs a hidden icon with its words, the picture heads the card when narrow and
 * leads a row when wide, and the card fits 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { CarOffer } from "./car-offer.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a compact car offer `width` pixels wide and returns its article. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<CarOffer>
			<CarOffer.Art>
				<svg viewBox="0 0 160 100" role="img" aria-label="Compact car" />
			</CarOffer.Art>
			<CarOffer.Details>
				<CarOffer.Title>
					Compact<CarOffer.Model>Velo C3 or similar</CarOffer.Model>
				</CarOffer.Title>
				<CarOffer.Specs>
					<CarOffer.Spec kind="seats">5 seats</CarOffer.Spec>
					<CarOffer.Spec kind="bags">2 bags</CarOffer.Spec>
					<CarOffer.Spec kind="transmission">Automatic</CarOffer.Spec>
					<CarOffer.Spec kind="electric">Electric</CarOffer.Spec>
					<CarOffer.Spec kind="ac">A/C</CarOffer.Spec>
				</CarOffer.Specs>
				<CarOffer.Perks>
					<CarOffer.Perk>Free cancellation</CarOffer.Perk>
					<CarOffer.Perk>Unlimited mileage</CarOffer.Perk>
				</CarOffer.Perks>
				<CarOffer.Vendor>
					<CarOffer.Company>
						<CarOffer.CompanyName>Tallow Rent</CarOffer.CompanyName>
						<CarOffer.Rating>8.6 · Excellent</CarOffer.Rating>
					</CarOffer.Company>
					<CarOffer.Pickup>In terminal · Merrow Airport</CarOffer.Pickup>
				</CarOffer.Vendor>
			</CarOffer.Details>
			<CarOffer.Price>
				<CarOffer.Amount>
					$38<CarOffer.Unit>/ day</CarOffer.Unit>
				</CarOffer.Amount>
				<CarOffer.Total>$266 total</CarOffer.Total>
				<CarOffer.Actions>
					<a href="/cars/c3">View deal</a>
				</CarOffer.Actions>
			</CarOffer.Price>
		</CarOffer>,
		{ container: host },
	);
	return host.querySelector("article")!;
}

describe("CarOffer", () => {
	test("heads the card with the class and model at the default level", () => {
		let card = mount(640);
		let heading = card.querySelector("[data-slot=car-offer-title]")!;
		expect(heading.tagName).toBe("H3");
		expect(heading.textContent).toBe("Compact · Velo C3 or similar");
	});

	test("takes the ambient heading level inside a scope", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<HeadingScope>
				<HeadingScope>
					<CarOffer>
						<CarOffer.Details>
							<CarOffer.Title>Midsize</CarOffer.Title>
						</CarOffer.Details>
					</CarOffer>
				</HeadingScope>
			</HeadingScope>,
			{ container: host },
		);
		expect(host.querySelector("[data-slot=car-offer-title]")?.tagName).toBe("H2");
	});

	test("pairs every spec's words with a hidden icon", () => {
		let card = mount(640);
		let specs = [...card.querySelectorAll<HTMLElement>("[data-slot=car-offer-spec]")];
		expect(specs.map((spec) => spec.textContent)).toEqual([
			"5 seats",
			"2 bags",
			"Automatic",
			"Electric",
			"A/C",
		]);
		for (let spec of specs) {
			expect(spec.querySelector("svg")?.closest("[aria-hidden=true]")).not.toBeNull();
		}
	});

	test("shows the company, its rating, the pickup point and both prices", () => {
		let card = mount(640);
		expect(card.querySelector("[data-slot=car-offer-vendor-name]")?.textContent).toBe(
			"Tallow Rent",
		);
		expect(card.querySelector("[data-slot=car-offer-rating]")?.textContent).toBe("8.6 · Excellent");
		expect(card.querySelector("[data-slot=car-offer-pickup]")?.textContent).toBe(
			"In terminal · Merrow Airport",
		);
		expect(card.querySelector("[data-slot=car-offer-amount]")?.firstChild?.textContent).toBe("$38");
		expect(card.querySelector("[data-slot=car-offer-total]")?.textContent).toBe("$266 total");
		expect(card.querySelector("[data-slot=car-offer-actions] a")?.getAttribute("href")).toBe(
			"/cars/c3",
		);
	});

	test("heads the card with the picture when narrow and leads a row with it when wide", () => {
		let narrow = mount(360);
		let art = narrow.querySelector("[data-slot=car-offer-art]")!.getBoundingClientRect();
		let details = narrow.querySelector("[data-slot=car-offer-details]")!.getBoundingClientRect();
		expect(details.top).toBeGreaterThanOrEqual(art.bottom - 0.5);
		mounted?.cleanup();
		document.body.replaceChildren();

		let wide = mount(800);
		art = wide.querySelector("[data-slot=car-offer-art]")!.getBoundingClientRect();
		details = wide.querySelector("[data-slot=car-offer-details]")!.getBoundingClientRect();
		let price = wide.querySelector("[data-slot=car-offer-price]")!.getBoundingClientRect();
		expect(details.left).toBeGreaterThanOrEqual(art.right - 0.5);
		expect(price.left).toBeGreaterThanOrEqual(details.right - 0.5);
	});

	test("fits a 320px column without overflowing", () => {
		let card = mount(320);
		expect(card.scrollWidth).toBeLessThanOrEqual(320);
		let right = card.getBoundingClientRect().right + 0.5;
		for (let part of card.querySelectorAll("[data-slot]")) {
			expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right);
		}
	});

	test("sets details and price in two columns when the picture is left out", () => {
		let host = document.createElement("div");
		host.style.width = "800px";
		document.body.appendChild(host);
		mounted = render(
			<CarOffer>
				<CarOffer.Details>
					<CarOffer.Title>Midsize</CarOffer.Title>
				</CarOffer.Details>
				<CarOffer.Price>
					<CarOffer.Amount>$52</CarOffer.Amount>
				</CarOffer.Price>
			</CarOffer>,
			{ container: host },
		);
		let card = host.querySelector("article")!.getBoundingClientRect();
		let details = host.querySelector("[data-slot=car-offer-details]")!.getBoundingClientRect();
		let price = host.querySelector("[data-slot=car-offer-price]")!.getBoundingClientRect();
		expect(Math.round(details.left)).toBe(Math.round(card.left + 1));
		expect(price.top).toBe(details.top);
	});

	test("replaces a spec's own icon with a caller's glyph", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<ul>
				<CarOffer.Spec kind="fuel">
					<CarOffer.SpecIcon>
						<svg data-custom="" />
					</CarOffer.SpecIcon>
					Hybrid
				</CarOffer.Spec>
			</ul>,
			{ container: host },
		);
		let spec = host.querySelector("[data-slot=car-offer-spec]")!;
		let own = spec.firstElementChild as HTMLElement;
		expect(getComputedStyle(own).display).toBe("none");
		expect(spec.textContent).toBe("Hybrid");
	});

	test("tints the whole width of a narrow card behind the picture", () => {
		let host = document.createElement("div");
		host.style.inlineSize = "390px";
		document.body.appendChild(host);
		mounted = render(
			<CarOffer>
				<CarOffer.Art>
					<svg viewBox="0 0 10 5" />
				</CarOffer.Art>
			</CarOffer>,
			{ container: host },
		);
		let card = host.querySelector("article")!;
		let art = host.querySelector("[data-slot=car-offer-art]")!;
		expect(art.getBoundingClientRect().width).toBeCloseTo(card.clientWidth, 0);
	});
});
