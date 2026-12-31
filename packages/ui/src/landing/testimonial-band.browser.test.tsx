/**
 * Lays a six-quote testimonial band out at desktop width in a real browser: every card
 * renders as one unbroken box, cards in a row share one height so columns end level,
 * and the quote grid spans the band's content width under its header.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { describe, expect, test } from "vitest";

import { facing, rightToLeft } from "../test/direction.js";

import { LandingHeader } from "./landing-header.js";
import { TestimonialBand } from "./testimonial-band.js";

/** Six quotes of uneven length, the shortest last, as a three-column band shows them. */
const QUOTES = [
	"We used to send forty messages a week about milk. Now we send none, and nobody buys a second bag.",
	"My brother lives two hours away and still sees the pharmacy list. We finally split the load.",
	"I plan Sunday night, tap once, and the list is done. That tap saves me an hour every week.",
	"The rota ended the bathroom argument. It just says whose week it is and everyone accepts it.",
	"Every shared-list app I tried left me out. This one works the same on my phone as on theirs.",
	"The evening summary is the only notification I keep.",
];

/** Mounts the band in a desktop-width column and returns its header title, grid and cards. */
function mountBand() {
	let host = document.createElement("div");
	host.style.width = "1152px";
	document.body.appendChild(host);
	let { container } = render(
		<TestimonialBand>
			<LandingHeader>
				<LandingHeader.Title>Fewer messages about milk</LandingHeader.Title>
			</LandingHeader>
			<TestimonialBand.Quotes>
				{QUOTES.map((quote, index) => (
					<TestimonialBand.Quote key={index}>
						<TestimonialBand.Text>{quote}</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Name>Person {index}</TestimonialBand.Name>
							<TestimonialBand.JobTitle>Household</TestimonialBand.JobTitle>
						</TestimonialBand.Caption>
					</TestimonialBand.Quote>
				))}
			</TestimonialBand.Quotes>
		</TestimonialBand>,
		{ container: host },
	);
	return {
		title: container.querySelector("h1, h2, h3")!.getBoundingClientRect(),
		grid: container.querySelector('[data-slot="testimonial-quotes"]')!.getBoundingClientRect(),
		cards: [...container.querySelectorAll('[data-slot="testimonial-quote"]')],
	};
}

describe("TestimonialBand grid", () => {
	test("renders every card as one box, with no fragment left at a column break", () => {
		let { cards } = mountBand();

		for (let card of cards) expect(card.getClientRects()).toHaveLength(1);
	});

	test("ends every column at the same y, with cards in a row at one height", () => {
		let { cards } = mountBand();
		let boxes = cards.map((card) => card.getBoundingClientRect());
		let bottoms = new Set(boxes.slice(3).map((box) => Math.round(box.bottom)));
		let heights = new Set(boxes.slice(0, 3).map((box) => Math.round(box.height)));

		expect(new Set(boxes.map((box) => Math.round(box.left))).size).toBe(3);
		expect(bottoms.size).toBe(1);
		expect(heights.size).toBe(1);
	});

	test("spans the content width the header sits in", () => {
		let { grid, title } = mountBand();

		expect(grid.left).toBe(title.left);
		expect(grid.width).toBe(1152);
	});
});

describe("TestimonialBand caption", () => {
	test("centres the avatar on the name, with or without a job title under it", () => {
		let host = document.createElement("div");
		host.style.width = "400px";
		document.body.appendChild(host);
		let { container } = render(
			<div>
				<TestimonialBand.Quote>
					<TestimonialBand.Caption>
						<TestimonialBand.Avatar>AR</TestimonialBand.Avatar>
						<TestimonialBand.Name>Ana Ruiz</TestimonialBand.Name>
						<TestimonialBand.JobTitle>SRE</TestimonialBand.JobTitle>
					</TestimonialBand.Caption>
				</TestimonialBand.Quote>
				<TestimonialBand.Quote>
					<TestimonialBand.Caption>
						<TestimonialBand.Avatar>TH</TestimonialBand.Avatar>
						<TestimonialBand.Name>Tom Hale</TestimonialBand.Name>
					</TestimonialBand.Caption>
				</TestimonialBand.Quote>
				<TestimonialBand.Quote>
					<TestimonialBand.Caption>
						<TestimonialBand.Name>No Avatar</TestimonialBand.Name>
					</TestimonialBand.Caption>
				</TestimonialBand.Quote>
			</div>,
			{ container: host },
		);
		let middle = (element: Element) => {
			let box = element.getBoundingClientRect();
			return box.top + box.height / 2;
		};
		let [full, short, bare] = [...container.querySelectorAll("figcaption")];
		let fullText = [...full!.querySelectorAll('[data-slot^="testimonial-"]')].slice(1);

		expect(middle(full!.querySelector('[data-slot="testimonial-avatar"]')!)).toBeCloseTo(
			(middle(fullText[0]!) + middle(fullText[1]!)) / 2,
			0,
		);
		expect(middle(short!.querySelector('[data-slot="testimonial-avatar"]')!)).toBeCloseTo(
			middle(short!.querySelector('[data-slot="testimonial-name"]')!),
			0,
		);
		expect(
			bare!.querySelector('[data-slot="testimonial-name"]')!.getBoundingClientRect().left,
		).toBe(bare!.getBoundingClientRect().left);
	});
});

describe("TestimonialBand right to left", () => {
	test("points a story link's arrow left", () => {
		rightToLeft();
		let { container } = render(<TestimonialBand.Link href="/story">Read it</TestimonialBand.Link>);

		expect(facing(container.querySelector("a > span")!, "right")).toBe("left");
	});

	test("fades the carousel's left edge, where the next card waits", () => {
		rightToLeft();
		let { container } = render(
			<TestimonialBand layout="carousel">
				<TestimonialBand.Quotes>
					<TestimonialBand.Quote>
						<TestimonialBand.Text>Short.</TestimonialBand.Text>
					</TestimonialBand.Quote>
				</TestimonialBand.Quotes>
			</TestimonialBand>,
		);
		let track = container.querySelector('[data-slot="testimonial-quotes"]')!;

		expect(getComputedStyle(track).maskImage).toContain("to left");
	});
});
