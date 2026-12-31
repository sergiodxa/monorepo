/**
 * Lays a group out in a real browser: two controls that bring their own rounding join
 * into one shape, square where they meet and rounded on the cluster's outer corners,
 * whichever of their styles reached the page first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Button } from "./button.js";
import { Group } from "./group.js";
import { Input } from "./input.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a 480px host and returns the host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "480px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** The four logical corner radii of `element`, in pixels. */
function corners(element: Element) {
	let style = getComputedStyle(element);
	return {
		startStart: Number.parseFloat(style.borderStartStartRadius),
		endStart: Number.parseFloat(style.borderEndStartRadius),
		startEnd: Number.parseFloat(style.borderStartEndRadius),
		endEnd: Number.parseFloat(style.borderEndEndRadius),
	};
}

describe("Group", () => {
	test("squares the corners an input and a button share and keeps the outer ones round", () => {
		let host = mount(
			<Group>
				<Input aria-label="API key" readOnly value="sk_live_123" />
				<Button variant="outline" color="neutral">
					Copy
				</Button>
			</Group>,
		);
		let input = corners(host.querySelector("input")!);
		let button = corners(host.querySelector("button")!);

		expect(input.startEnd).toBe(0);
		expect(input.endEnd).toBe(0);
		expect(input.startStart).toBeGreaterThan(0);
		expect(input.endStart).toBeGreaterThan(0);
		expect(button.startStart).toBe(0);
		expect(button.endStart).toBe(0);
		expect(button.startEnd).toBeGreaterThan(0);
		expect(button.endEnd).toBeGreaterThan(0);
	});

	test("squares both sides of a control between two others", () => {
		let host = mount(
			<Group>
				<Button variant="outline" color="neutral">
					Less
				</Button>
				<Input aria-label="Quantity" defaultValue="1" />
				<Button variant="outline" color="neutral">
					More
				</Button>
			</Group>,
		);
		let middle = corners(host.querySelector("input")!);

		expect(Object.values(middle)).toEqual([0, 0, 0, 0]);
	});

	test("keeps the last control's corners round before a trailing prefetch hint", () => {
		let host = mount(
			<Group>
				<Input aria-label="Search" />
				<Button variant="outline" color="neutral">
					Go
				</Button>
				<link rel="prefetch" href="/search" />
			</Group>,
		);
		let button = corners(host.querySelector("button")!);

		expect(button.startEnd).toBeGreaterThan(0);
		expect(button.endEnd).toBeGreaterThan(0);
	});

	test("rounds an icon-only button at the end as its labelled siblings are", () => {
		let host = mount(
			<Group>
				<Input aria-label="API key" />
				<Button aria-label="Copy">
					<svg />
				</Button>
			</Group>,
		);

		expect(corners(host.querySelector("button")!)).toEqual({
			startStart: 0,
			endStart: 0,
			startEnd: corners(host.querySelector("input")!).startStart,
			endEnd: corners(host.querySelector("input")!).startStart,
		});
	});

	test("gives a control back its corners while its neighbour is hidden", () => {
		let host = mount(
			<Group>
				<Button hidden>Before</Button>
				<Input aria-label="Email" />
				<Button hidden>After</Button>
			</Group>,
		);
		let input = corners(host.querySelector("input")!);

		expect(Object.values(input).every((radius) => radius > 0)).toBe(true);
		expect(getComputedStyle(host.querySelector("input")!).marginInlineStart).toBe("0px");
	});

	test("rings the whole cluster around its one invalid field", () => {
		let host = mount(
			<Group>
				<Input aria-label="Email" aria-invalid="true" />
				<Button>Clear</Button>
			</Group>,
		);

		expect(getComputedStyle(host.querySelector('[role="group"]')!).outlineStyle).toBe("solid");
		expect(getComputedStyle(host.querySelector("input")!).outlineStyle).toBe("none");
	});

	test("rings only the invalid field when a group holds two", () => {
		let host = mount(
			<Group>
				<Input aria-label="From" />
				<Input aria-label="To" aria-invalid="true" />
			</Group>,
		);

		expect(getComputedStyle(host.querySelector('[role="group"]')!).outlineStyle).toBe("none");
		expect(getComputedStyle(host.querySelectorAll("input")[1]!).outlineStyle).toBe("solid");
	});
});
