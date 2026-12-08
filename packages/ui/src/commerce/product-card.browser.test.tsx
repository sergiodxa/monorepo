/**
 * Holds the product card to its contract in a real browser: the title link covers the card
 * as its one tab stop, the action stays clickable above it, and the parts lay out as given.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ProductCard } from "./product-card.js";

import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Seven colours, two more than the card draws. */
const SWATCHES = ["#111", "#222", "#333", "#444", "#555", "#666", "#777"].map((color, index) => ({
	name: `Colour ${index + 1}`,
	color,
}));

/** Mounts a card 240px wide and returns its article. */
function mount(): HTMLElement {
	let shown = SWATCHES.slice(0, 5);
	mounted = render(
		<div style={{ inlineSize: "240px" }}>
			<ProductCard>
				<ProductCard.Media>
					<ProductCard.Image>
						<svg viewBox="0 0 4 5" />
					</ProductCard.Image>
					<ProductCard.HoverImage>
						<svg viewBox="0 0 4 5" />
					</ProductCard.HoverImage>
					<ProductCard.Badges>
						<span>New</span>
					</ProductCard.Badges>
					<ProductCard.Action>
						<button type="button" aria-label="Save">
							♡
						</button>
					</ProductCard.Action>
				</ProductCard.Media>
				<ProductCard.Title>
					<ProductCard.Link href="/posters/dune">Dune at dusk</ProductCard.Link>
				</ProductCard.Title>
				<ProductCard.Subtitle>Ana Ortiz</ProductCard.Subtitle>
				<ProductCard.Price>$45.00</ProductCard.Price>
				<ProductCard.Swatches aria-label="Colours">
					{shown.map((swatch) => (
						<ProductCard.Swatch name={swatch.name} color={swatch.color} />
					))}
					<ProductCard.SwatchMore>{`+${SWATCHES.length - shown.length}`}</ProductCard.SwatchMore>
				</ProductCard.Swatches>
			</ProductCard>
		</div>,
	);
	return mounted.container.querySelector<HTMLElement>('[data-slot="product-card"]')!;
}

describe("ProductCard", () => {
	test("is an article whose one link is the title, stretched over the card", () => {
		let card = mount();
		let links = card.querySelectorAll("a");
		expect(card.tagName).toBe("ARTICLE");
		expect(links).toHaveLength(1);
		expect(links[0]!.getAttribute("href")).toBe("/posters/dune");
		let box = card.getBoundingClientRect();
		let center = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
		expect(center === links[0] || links[0]!.contains(center)).toBe(true);
	});

	test("keeps the action above the stretched link", () => {
		let card = mount();
		let action = card.querySelector("button")!;
		let box = action.getBoundingClientRect();
		expect(document.elementFromPoint(box.left + 4, box.top + 4)).toBe(action);
	});

	test("draws the picture at 4 / 5 and hides the hover picture at rest", () => {
		let card = mount();
		let media = card.querySelector<HTMLElement>('[data-slot="product-card-media"]')!;
		let box = media.getBoundingClientRect();
		expect(Math.round((box.width / box.height) * 100)).toBe(80);
		let hover = card.querySelector<HTMLElement>('[data-slot="product-card-hover"]')!;
		expect(getComputedStyle(hover).opacity).toBe("0");
	});

	test("draws the colours it is given, then the count of the rest", () => {
		let card = mount();
		expect(card.querySelectorAll('[data-slot="product-card-swatch"]')).toHaveLength(5);
		expect(card.querySelector('[data-slot="product-card-swatch-more"]')!.textContent).toBe("+2");
		expect(card.querySelector("ul")!.getAttribute("aria-label")).toBe("Colours");
	});

	test("sets the title half a rem under the picture and the text parts tight", () => {
		let card = mount();
		let media = card.querySelector('[data-slot="product-card-media"]')!.getBoundingClientRect();
		let title = card.querySelector('[data-slot="product-card-title"]')!.getBoundingClientRect();
		let subtitle = card
			.querySelector('[data-slot="product-card-subtitle"]')!
			.getBoundingClientRect();
		expect(Math.round(title.top - media.bottom)).toBe(12);
		expect(Math.round(subtitle.top - title.bottom)).toBe(4);
	});

	test("draws a title-only card, with no picture frame left behind", () => {
		mounted = render(
			<ProductCard>
				<ProductCard.Title level={2}>
					<ProductCard.Link href="/p">Plain</ProductCard.Link>
				</ProductCard.Title>
			</ProductCard>,
		);
		let card = mounted.container.querySelector('[data-slot="product-card"]')!;
		expect(card.querySelector("h2")!.textContent).toBe("Plain");
		expect(card.querySelector('[data-slot="product-card-media"]')).toBeNull();
	});
});
