/**
 * Renders `RecipeCard` in a real browser: one column on a narrow card, ingredients beside the
 * method under their own headings from 40rem, the notes in a third column from 60rem, and the
 * ingredients drawn from their items with the amounts lined up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { RecipeCard } from "./recipe-card.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** What the soup takes. */
const INGREDIENTS = [
	{ amount: "3", item: "leeks" },
	{ amount: "500 g", item: "floury potatoes" },
	{ amount: "1 l", item: "stock" },
];

/** Mounts the full card in a host `width` pixels wide and returns the card. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<HeadingScope level={2}>
			<RecipeCard>
				<RecipeCard.Title>Leek and potato soup</RecipeCard.Title>
				<RecipeCard.Meta>
					<div>
						<dt>Serves</dt>
						<dd>4</dd>
					</div>
				</RecipeCard.Meta>
				<RecipeCard.Heading>Get out</RecipeCard.Heading>
				<RecipeCard.Ingredients items={INGREDIENTS}>
					{(ingredient) => (
						<RecipeCard.Ingredient>
							<RecipeCard.Amount>{ingredient.amount}</RecipeCard.Amount>
							<span>{ingredient.item}</span>
						</RecipeCard.Ingredient>
					)}
				</RecipeCard.Ingredients>
				<RecipeCard.Heading>Then</RecipeCard.Heading>
				<RecipeCard.Method>
					<li>Sweat the leeks.</li>
					<li>Add the potatoes and stock.</li>
				</RecipeCard.Method>
				<RecipeCard.Margin aria-label="On the back of the card">
					<RecipeCard.Note>
						<time datetime="2025-12-02">2 Dec 2025</time>
						<p>More pepper.</p>
					</RecipeCard.Note>
				</RecipeCard.Margin>
			</RecipeCard>
		</HeadingScope>,
		{ container: host },
	);
	return host.querySelector("[data-slot=recipe-card]")!;
}

/** The part of the card marked `slot`. */
function part(card: HTMLElement, slot: string, index = 0): HTMLElement {
	return card.querySelectorAll<HTMLElement>(`[data-slot=recipe-card-${slot}]`)[index]!;
}

describe("RecipeCard", () => {
	test("draws one ingredient per item, the amounts in a column", () => {
		let card = mount(400);
		let rows = [...card.querySelectorAll<HTMLElement>("[data-slot=recipe-card-ingredient]")];
		expect(rows.map((row) => row.textContent)).toEqual([
			"3leeks",
			"500 gfloury potatoes",
			"1 lstock",
		]);
		let items = rows.map((row) => row.lastElementChild!.getBoundingClientRect().left);
		expect(new Set(items.map(Math.round)).size).toBe(1);
	});

	test("puts the title one level above the section headings", () => {
		let card = mount(400);
		expect(part(card, "title").tagName).toBe("H2");
		expect(part(card, "heading").tagName).toBe("H3");
	});

	test("stacks every part in one column on a narrow card", () => {
		let card = mount(400);
		expect(part(card, "ingredients").offsetLeft).toBe(part(card, "method").offsetLeft);
		expect(part(card, "method").offsetTop).toBeGreaterThan(part(card, "ingredients").offsetTop);
	});

	test("sets the method beside the ingredients, each under its heading, from 40rem", () => {
		let card = mount(720);
		let ingredients = part(card, "ingredients");
		let method = part(card, "method");
		expect(method.offsetLeft).toBeGreaterThan(ingredients.offsetLeft);
		expect(method.offsetTop).toBe(ingredients.offsetTop);
		expect(part(card, "heading", 1).offsetLeft).toBe(method.offsetLeft);
		expect(part(card, "margin").offsetTop).toBeGreaterThan(method.offsetTop);
	});

	test("gives the notes a third column from 60rem", () => {
		let card = mount(1100);
		let method = part(card, "method");
		let margin = part(card, "margin");
		expect(margin.offsetLeft).toBeGreaterThan(method.offsetLeft);
		expect(margin.offsetTop).toBeLessThanOrEqual(part(card, "heading").offsetTop);
	});

	test("numbers the method in the accent", () => {
		let card = mount(400);
		expect(getComputedStyle(part(card, "method")).listStyleType).toBe("decimal");
		expect(getComputedStyle(part(card, "ingredients")).listStyleType).toBe("none");
	});

	test("fills a centring flex parent rather than collapsing to its content", () => {
		let host = document.createElement("div");
		host.style.cssText = "display: flex; justify-content: center; width: 600px";
		document.body.appendChild(host);
		mounted = render(
			<RecipeCard>
				<RecipeCard.Title>Soup</RecipeCard.Title>
			</RecipeCard>,
			{ container: host },
		);
		expect(host.querySelector<HTMLElement>("[data-slot=recipe-card]")!.offsetWidth).toBe(600);
	});
});
