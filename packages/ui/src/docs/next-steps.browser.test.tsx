/**
 * Renders the "Next steps" block in a real browser: its title is a heading at the scope's
 * level with a linkable id, every card is wholly a link, the list variant rules its rows,
 * and a 320px column never overflows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { HeadingScope } from "../components/heading-scope.js";
import { Typeset } from "../components/typeset.js";
import { facing, rightToLeft } from "../test/direction.js";

import { NextSteps } from "./next-steps.js";

/** One destination a block links to. */
interface Destination {
	title: string;
	href: string;
	description: string;
}

const ITEMS: Destination[] = [
	{ title: "Add an alert", href: "/docs/alerts", description: "Page the person on call." },
	{
		title: "Publish a status page",
		href: "/docs/status-pages",
		description: "Tell customers what is down before they ask.",
	},
	{ title: "Invite your team", href: "/docs/team", description: "Share monitors and on-call." },
];

namespace Block {
	export interface Props {
		id?: string;
		variant?: NextSteps.Variant;
	}
}

/** The block as a guide writes it: a heading over one card per destination. */
function Block(handle: Handle<Block.Props>) {
	return () => {
		let { id, variant } = handle.props;
		return (
			<NextSteps variant={variant} aria-labelledby={id}>
				<NextSteps.Title id={id}>Next steps</NextSteps.Title>
				<NextSteps.List>
					{ITEMS.map((item) => (
						<NextSteps.Item>
							<NextSteps.Link href={item.href}>
								<NextSteps.LinkTitle>{item.title}</NextSteps.LinkTitle>
								<NextSteps.Description>{item.description}</NextSteps.Description>
							</NextSteps.Link>
						</NextSteps.Item>
					))}
				</NextSteps.List>
			</NextSteps>
		);
	};
}

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 720): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

beforeEach(async () => {
	await page.viewport(1024, 768);
});

afterEach(() => {
	document.body.replaceChildren();
});

describe("NextSteps", () => {
	test("titles the block with an h2 by default, carrying the id a TOC links to", () => {
		let host = mount(<Block id="next-steps" />);
		let heading = host.querySelector('[data-slot="next-steps-title"]')!;
		let section = host.querySelector("section")!;

		expect(heading.tagName).toBe("H2");
		expect(heading.id).toBe("next-steps");
		expect(section.getAttribute("aria-labelledby")).toBe("next-steps");
	});

	test("names the block by its title through a generated id when none is written", () => {
		let host = mount(<Block />);
		let heading = host.querySelector('[data-slot="next-steps-title"]')!;

		expect(heading.id).not.toBe("");
		expect(host.querySelector("section")!.getAttribute("aria-labelledby")).toBe(heading.id);
	});

	test("draws the list without a title, and a title alone at the default level", () => {
		let host = mount(
			<>
				<NextSteps aria-label="More">
					<NextSteps.List>
						<NextSteps.Item>
							<NextSteps.Link href="/docs/a">
								<NextSteps.LinkTitle>A</NextSteps.LinkTitle>
							</NextSteps.Link>
						</NextSteps.Item>
					</NextSteps.List>
				</NextSteps>
				<NextSteps.Title level={4}>Alone</NextSteps.Title>
			</>,
		);

		expect(host.querySelector("section")!.children).toHaveLength(1);
		expect(host.querySelector('[data-slot="next-steps-arrow"]')).not.toBeNull();
		expect(host.querySelector("h4")!.textContent).toBe("Alone");
	});

	test("takes the level of the surrounding HeadingScope", () => {
		let host = mount(
			<HeadingScope level={3}>
				<Block />
			</HeadingScope>,
		);

		expect(host.querySelector('[data-slot="next-steps-title"]')?.tagName).toBe("H3");
	});

	test("makes each whole card the link", () => {
		let host = mount(<Block />);
		let links = [...host.querySelectorAll<HTMLAnchorElement>('[data-slot="next-steps-link"]')];

		expect(links.map((link) => link.getAttribute("href"))).toEqual([
			"/docs/alerts",
			"/docs/status-pages",
			"/docs/team",
		]);
		for (let link of links) {
			let box = link.getBoundingClientRect();
			expect(document.elementFromPoint(box.right - 3, box.bottom - 3)?.closest("a")).toBe(link);
		}
	});

	test("rules the rows of the list variant", () => {
		let host = mount(<Block variant="list" />);
		let row = host.querySelector("li")!;

		expect(getComputedStyle(row).borderBlockEndWidth).toBe("1px");
		expect(getComputedStyle(row.querySelector("a")!).borderBlockStartWidth).toBe("0px");
	});

	test("fits a 320px viewport in either variant", async () => {
		await page.viewport(320, 640);
		mount(<Block />, 288);
		mount(<Block variant="list" />, 288);

		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});

	test("keeps Typeset's link and list rules off its cards inside prose", () => {
		let host = mount(
			<Typeset preset="docs">
				<p>Intro</p>
				<Block />
			</Typeset>,
		);
		let link = host.querySelector<HTMLElement>('[data-slot="next-steps-link"]')!;
		let second = host.querySelectorAll<HTMLElement>('[data-slot="next-steps-list"] > li')[1]!;
		let root = host.querySelector<HTMLElement>('[data-slot="next-steps"]')!;
		expect(getComputedStyle(link).textDecorationLine).toBe("none");
		expect(getComputedStyle(second).marginBlockStart).toBe("0px");
		expect(Number.parseFloat(getComputedStyle(root).marginBlockStart)).toBeGreaterThan(0);
	});
});

describe("NextSteps card height", () => {
	test("fills each slot, so a row's cards are as tall as each other", () => {
		let host = mount(<Block />, 760);
		let slots = [...host.querySelectorAll('[data-slot="next-steps-list"] > li')];
		let heights = slots.map((slot) => slot.getBoundingClientRect().height);
		expect(new Set(slots.map((slot) => slot.getBoundingClientRect().top)).size).toBe(1);
		expect(slots.map((slot) => slot.querySelector("a")!.getBoundingClientRect().height)).toEqual(
			heights,
		);
		expect(new Set(heights).size).toBe(1);
	});
});

describe("NextSteps right to left", () => {
	test("points a link's arrow left and nudges it left on hover", async () => {
		rightToLeft();
		let host = mount(<Block />);
		let arrow = host.querySelector('[data-slot="next-steps-arrow"]')!;

		expect(facing(arrow, "right")).toBe("left");
		await userEvent.hover(arrow.closest("a")!);
		await expect.poll(() => getComputedStyle(arrow).translate).toBe("-2px");
	});
});
