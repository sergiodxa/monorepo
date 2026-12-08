/**
 * Lays the pricing and testimonial bands out in a real browser: the featured plan reads
 * first on a phone, plans share one row on a wide band or centre a lone last plan, their
 * actions line up in the CTA chrome, and testimonial cards fill rows of columns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { describe, expect, test } from "vitest";

import { Button } from "../components/button.js";
import { landingCtaChrome } from "../styles/landing.js";

import { CheckList, CheckRow } from "./check-row.js";
import { LandingHeader } from "./landing-header.js";
import { PricingBand } from "./pricing-band.js";
import { TestimonialBand } from "./testimonial-band.js";

import "../reset.css";

/** Mounts a band in a column of the given width attached to the document, so it gets real layout. */
function mount(width: number, node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	return render(node, { container: host }).container;
}

/** Props for {@link plan}: what a test plan card holds besides its name. */
interface PlanOptions {
	price?: string;
	period?: string;
	featured?: boolean;
	features?: string[];
	action?: RemixNode;
}

/** One plan card composed from the band's parts, with only the parts a test asks for. */
function plan(name: string, options: PlanOptions = {}): RemixNode {
	return (
		<PricingBand.Plan featured={options.featured}>
			<PricingBand.PlanHeader>
				<PricingBand.Name>{name}</PricingBand.Name>
			</PricingBand.PlanHeader>
			<PricingBand.Price>
				{options.price ?? "$0"}
				{options.period ? <PricingBand.Period>{options.period}</PricingBand.Period> : null}
			</PricingBand.Price>
			{options.features ? (
				<CheckList>
					{options.features.map((feature) => (
						<CheckRow>{feature}</CheckRow>
					))}
				</CheckList>
			) : null}
			<PricingBand.Action>{options.action ?? <a href={`/${name}`}>Start</a>}</PricingBand.Action>
		</PricingBand.Plan>
	);
}

/** A pricing band of the given plans under a header. */
function band(...cards: RemixNode[]): RemixNode {
	return (
		<PricingBand>
			<LandingHeader>
				<LandingHeader.Title>Pricing</LandingHeader.Title>
			</LandingHeader>
			<PricingBand.Plans>{cards}</PricingBand.Plans>
		</PricingBand>
	);
}

/** Three plans with the middle one featured and a longer feature list on the last. */
function plans(): RemixNode {
	return band(
		plan("Hobby"),
		plan("Team", { price: "$29", period: "/month", featured: true }),
		plan("Business", { price: "$99", period: "/month", features: ["One", "Two", "Three"] }),
	);
}

/** The rendered box of each plan card, in source order. */
function cards(root: HTMLElement): DOMRect[] {
	return [...root.querySelectorAll('[data-slot="pricing-plan"]')].map((card) =>
		card.getBoundingClientRect(),
	);
}

describe("pricing band layout", () => {
	test("a phone-width band stacks the plans with the featured one first", () => {
		let root = mount(375, plans());
		let [hobby, team, business] = cards(root);

		expect(team!.top).toBeLessThan(hobby!.top);
		expect(hobby!.top).toBeLessThan(business!.top);
		expect(team!.left).toBe(hobby!.left);
	});

	test("a wide band sets every plan in one row with their actions aligned", () => {
		let root = mount(900, plans());
		let [hobby, team, business] = cards(root);
		let actions = [...root.querySelectorAll('[data-slot="pricing-plan-action"]')].map(
			(action) => action.getBoundingClientRect().top,
		);

		expect(team!.top).toBe(hobby!.top);
		expect(business!.top).toBe(hobby!.top);
		expect(hobby!.right).toBeLessThanOrEqual(team!.left);
		expect(team!.right).toBeLessThanOrEqual(business!.left);
		expect(new Set(actions).size).toBe(1);
	});
});

describe("pricing band rows and actions", () => {
	test("three plans at 768px stack one a row at the full width, with none left alone", () => {
		let root = mount(768, plans());
		let grid = root.querySelector('[data-slot="pricing-plans"]')!.getBoundingClientRect();
		let [hobby, team, business] = cards(root);

		for (let card of [hobby!, team!, business!]) {
			expect(card.left).toBeCloseTo(grid.left, 0);
			expect(card.right).toBeCloseTo(grid.right, 0);
		}
		expect(team!.top).toBeGreaterThan(hobby!.bottom);
		expect(business!.top).toBeGreaterThan(team!.bottom);
	});

	test("four plans at 768px pair up in two full rows", () => {
		let root = mount(
			768,
			band(
				plan("One"),
				plan("Two", { price: "$9" }),
				plan("Three", { price: "$29" }),
				plan("Four", { price: "$99" }),
			),
		);
		let [one, two, three, four] = cards(root);

		expect(two!.top).toBe(one!.top);
		expect(four!.top).toBe(three!.top);
		expect(three!.left).toBe(one!.left);
		expect(four!.right).toBe(two!.right);
	});

	test("plan actions match a hero CTA's height and pill radius", () => {
		let root = mount(
			900,
			<div style={{ "--ui-landing-cta-radius": "9999px" }}>
				<Button color="brand" mix={[landingCtaChrome()]}>
					Start free
				</Button>
				{band(plan("Team", { price: "$29", action: <Button color="brand">Start</Button> }))}
			</div>,
		);
		let [hero, planButton] = [...root.querySelectorAll("button")].map((button) => ({
			height: button.getBoundingClientRect().height,
			radius: getComputedStyle(button).borderStartStartRadius,
			shadow: getComputedStyle(button).boxShadow,
		}));

		expect(planButton!.height).toBe(hero!.height);
		expect(planButton!.height).toBe(40);
		expect(planButton!.radius).toBe(hero!.radius);
		expect(planButton!.shadow).toBe(hero!.shadow);
	});
});

describe("pricing band plan tokens", () => {
	test("a page squares and flattens every plan through the plan tokens", () => {
		let root = mount(
			900,
			<div style={{ "--ui-landing-plan-radius": "0px", "--ui-landing-plan-lift": "0 0 #0000" }}>
				{plans()}
			</div>,
		);
		let plain = root.querySelector('[data-slot="pricing-plan"]:not([data-featured])');
		let featured = root.querySelector('[data-slot="pricing-plan"][data-featured]');

		expect(getComputedStyle(plain!).borderStartStartRadius).toBe("0px");
		expect(getComputedStyle(featured!).borderStartStartRadius).toBe("0px");
		expect(getComputedStyle(featured!, "::after").boxShadow).toBe(
			"rgba(0, 0, 0, 0) 0px 0px 0px 0px",
		);
	});

	test("plans keep their rounded corners and lift when no token is set", () => {
		let root = mount(900, plans());
		let featured = root.querySelector('[data-slot="pricing-plan"][data-featured]');

		expect(getComputedStyle(featured!).borderStartStartRadius).toBe("24px");
		expect(getComputedStyle(featured!, "::after").boxShadow).not.toBe("none");
	});
});

describe("testimonial band layout", () => {
	test("a wide band flows quotes into three columns and a phone into one", () => {
		let quotes = (
			<TestimonialBand>
				<LandingHeader>
					<LandingHeader.Title>Quotes</LandingHeader.Title>
				</LandingHeader>
				<TestimonialBand.Quotes>
					{["One", "Two", "Three"].map((text) => (
						<TestimonialBand.Quote>
							<TestimonialBand.Text>{text}</TestimonialBand.Text>
							<TestimonialBand.Caption>
								<TestimonialBand.Name>{text[0]}</TestimonialBand.Name>
							</TestimonialBand.Caption>
						</TestimonialBand.Quote>
					))}
				</TestimonialBand.Quotes>
			</TestimonialBand>
		);
		let lefts = (root: HTMLElement) =>
			new Set(
				[...root.querySelectorAll("figure")].map((figure) => figure.getBoundingClientRect().left),
			);

		expect(lefts(mount(900, quotes)).size).toBe(3);
		expect(lefts(mount(375, quotes)).size).toBe(1);
	});
});

describe("pricing band plan parts", () => {
	test("the name row, price and pitch sit 1rem apart and the features 1.5rem below", () => {
		let root = mount(
			900,
			band(
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Team</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>$29</PricingBand.Price>
					<PricingBand.Description>For teams</PricingBand.Description>
					<CheckList>
						<CheckRow>One</CheckRow>
					</CheckList>
				</PricingBand.Plan>,
			),
		);
		let box = (slot: string) =>
			root.querySelector(`[data-slot="${slot}"]`)!.getBoundingClientRect();

		expect(box("pricing-plan-price").top - box("pricing-plan-header").bottom).toBe(16);
		expect(box("pricing-plan-description").top - box("pricing-plan-price").bottom).toBe(16);
		expect(box("check-list").top - box("pricing-plan-description").bottom).toBe(24);
	});

	test("a plan with only a price and an action still pins the action to its foot", () => {
		let root = mount(
			900,
			band(
				plan("Tall", { features: ["One", "Two", "Three", "Four"] }),
				<PricingBand.Plan>
					<PricingBand.Price>Custom</PricingBand.Price>
					<PricingBand.Action>
						<a href="/sales">Talk</a>
					</PricingBand.Action>
				</PricingBand.Plan>,
			),
		);
		let actions = [...root.querySelectorAll('[data-slot="pricing-plan-action"]')].map(
			(action) => action.getBoundingClientRect().top,
		);

		expect(new Set(actions).size).toBe(1);
	});
});
