/**
 * Lays the docs pager out in a real browser: the whole card is the link, an absent side
 * draws nothing and a lone card fills the row, the section shows only on a
 * crossing, the arrow nudges on hover except under reduced motion, and 320px never overflows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";

import { facing, rightToLeft } from "../test/direction.js";

import { DocsPager } from "./docs-pager.js";

/** One neighbouring page, as `findNeighbours` returns it. */
interface Entry {
	title: string;
	href: string;
	section?: string;
}

const PREVIOUS: Entry = { title: "Install", href: "/docs/install", section: "Start" };

const NEXT: Entry = {
	title: "Route alerts to the person on call this week",
	href: "/docs/alerts",
	section: "Guides",
};

namespace Pager {
	export interface Props {
		previous?: Entry | null;
		next?: Entry | null;
		section?: string;
		prefetch?: DocsPager.Prefetch;
	}
}

/** The pager as a docs layout writes it: one card per neighbour, naming a crossed section. */
function Pager(handle: Handle<Pager.Props>) {
	return () => {
		let { previous, next, section, prefetch } = handle.props;
		let card = (entry: Entry, direction: DocsPager.Direction, word: string) => (
			<DocsPager.Link direction={direction} href={entry.href}>
				<DocsPager.Label>
					{word}
					{entry.section && entry.section !== section ? (
						<DocsPager.Section>{entry.section}</DocsPager.Section>
					) : null}
				</DocsPager.Label>
				<DocsPager.Title>{entry.title}</DocsPager.Title>
			</DocsPager.Link>
		);
		return (
			<DocsPager aria-label="Pagination" prefetch={prefetch}>
				{previous ? card(previous, "previous", "Previous") : null}
				{next ? card(next, "next", "Next") : null}
			</DocsPager>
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

/** The pager's cards, in source order. */
function cards(host: HTMLElement): HTMLAnchorElement[] {
	return [...host.querySelectorAll<HTMLAnchorElement>('[data-slot="docs-pager-card"]')];
}

beforeEach(async () => {
	await page.viewport(1024, 768);
});

afterEach(async () => {
	document.body.replaceChildren();
	await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

describe("DocsPager", () => {
	test("prefetches both neighbours only when asked", () => {
		let plain = mount(<Pager previous={PREVIOUS} next={NEXT} />);
		expect(cards(plain).every((card) => !card.hasAttribute("data-rmx-prefetch"))).toBe(true);
		plain.remove();

		let eager = mount(<Pager previous={PREVIOUS} next={NEXT} prefetch="viewport" />);
		expect(cards(eager).map((card) => card.dataset.rmxPrefetch)).toEqual(["viewport", "viewport"]);
	});

	test("makes the whole card the link, corners included", () => {
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} section="Start" />);

		for (let card of cards(host)) {
			let box = card.getBoundingClientRect();
			let corner = document.elementFromPoint(box.left + 3, box.bottom - 3);
			expect(corner?.closest("a")).toBe(card);
			let opposite = document.elementFromPoint(box.right - 3, box.top + 3);
			expect(opposite?.closest("a")).toBe(card);
		}
	});

	test("marks each card with its direction for link relations", () => {
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} />);
		let [previous, next] = cards(host);

		expect(previous?.getAttribute("rel")).toBe("prev");
		expect(previous?.getAttribute("href")).toBe("/docs/install");
		expect(next?.getAttribute("rel")).toBe("next");
		expect(host.querySelector("nav")?.getAttribute("aria-label")).toBe("Pagination");
	});

	for (let [side, props] of [
		["previous", { previous: PREVIOUS, next: null }],
		["next", { previous: null, next: NEXT }],
	] as const) {
		test(`renders a lone ${side} card alone, filling the row with no empty column`, () => {
			let host = mount(<Pager {...props} />);
			let nav = host.querySelector("nav")!.getBoundingClientRect();
			let grid = host.querySelector("nav > div")!;

			expect(cards(host)).toHaveLength(1);
			expect(grid.children).toHaveLength(1);
			expect(getComputedStyle(grid).gridTemplateColumns.split(" ")).toHaveLength(1);
			expect(cards(host)[0]!.getBoundingClientRect().width).toBeCloseTo(nav.width, 0);
		});
	}

	test("sets a pair side by side when the pager is wide", () => {
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} />);
		let grid = host.querySelector("nav > div")!;

		expect(getComputedStyle(grid).gridTemplateColumns.split(" ")).toHaveLength(2);
	});

	test("draws a label alone with its arrow after the word", () => {
		let host = mount(<DocsPager.Label>Next</DocsPager.Label>);
		let label = host.querySelector('[data-slot="docs-pager-label"]')!;

		expect(label.lastElementChild?.getAttribute("data-slot")).toBe("docs-pager-arrow");
	});

	test("names the destination's section only when it differs from the current one", () => {
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} section="Start" />);
		let [previous, next] = cards(host);

		expect(previous?.querySelector('[data-slot="docs-pager-section"]')).toBeNull();
		expect(next?.querySelector('[data-slot="docs-pager-section"]')?.textContent).toBe("Guides");
	});

	test("nudges the arrow toward the destination on hover", async () => {
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} />);
		let [, next] = cards(host);
		let arrow = next!.querySelector<SVGElement>('[data-slot="docs-pager-arrow"]')!;

		expect(getComputedStyle(arrow).translate).toBe("none");
		await userEvent.hover(next!);
		await expect.poll(() => getComputedStyle(arrow).translate).toBe("2px");
	});

	test("keeps the arrow still on hover under reduced motion", async () => {
		await cdp().send("Emulation.setEmulatedMedia", {
			features: [{ name: "prefers-reduced-motion", value: "reduce" }],
		});
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} />);
		let [, next] = cards(host);
		let arrow = next!.querySelector<SVGElement>('[data-slot="docs-pager-arrow"]')!;

		await userEvent.hover(next!);
		expect(getComputedStyle(arrow).translate).toBe("none");
	});

	test("stacks the cards at 320px without overflowing the page", async () => {
		await page.viewport(320, 640);
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} />, 288);
		let [previous, next] = cards(host);

		expect(next!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			previous!.getBoundingClientRect().bottom,
		);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});
});

describe("DocsPager right to left", () => {
	test("points each arrow toward its page and nudges it that way on hover", async () => {
		rightToLeft();
		let host = mount(<Pager previous={PREVIOUS} next={NEXT} />);
		let [previous, next] = cards(host);
		let back = previous!.querySelector('[data-slot="docs-pager-arrow"]')!;
		let forward = next!.querySelector('[data-slot="docs-pager-arrow"]')!;

		expect(facing(back, "left")).toBe("right");
		expect(facing(forward, "right")).toBe("left");
		await userEvent.hover(next!);
		await expect.poll(() => getComputedStyle(forward).translate).toBe("-2px");
		await userEvent.hover(previous!);
		await expect.poll(() => getComputedStyle(back).translate).toBe("2px");
	});
});
