/**
 * Stacks `ImagePlaceholder`s and `Logo`s in a real browser: the count takes the size of the
 * boxes it trails, and two-letter initials stay clear of the box overlapping them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ImagePlaceholder } from "./image-placeholder.js";
import { Logo } from "./logo.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: RemixNode, width = 400): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** Two-letter initials as wide as a stack usually carries. */
const INITIALS = ["TS", "AG", "JL"];

/** A stack of each component at `size`, trailed by its count. */
const STACKS = {
	ImagePlaceholder: (size: ImagePlaceholder.Size) => (
		<ImagePlaceholder.Group>
			{INITIALS.map((initials) => (
				<ImagePlaceholder key={initials} size={size}>
					<ImagePlaceholder.Fallback>{initials}</ImagePlaceholder.Fallback>
				</ImagePlaceholder>
			))}
			<ImagePlaceholder.GroupCount>+7</ImagePlaceholder.GroupCount>
		</ImagePlaceholder.Group>
	),
	Logo: (size: Logo.Size) => (
		<Logo.Group>
			{INITIALS.map((initials) => (
				<Logo key={initials} size={size}>
					<Logo.Fallback>{initials}</Logo.Fallback>
				</Logo>
			))}
			<Logo.Group.Count>+7</Logo.Group.Count>
		</Logo.Group>
	),
};

for (let [name, stack] of Object.entries(STACKS)) {
	describe(`${name}.Group`, () => {
		for (let size of ["sm", "md", "lg"] as const) {
			test(`gives the count the size and text of its ${size} siblings`, () => {
				let [first, , , count] = mount(stack(size)).querySelector('[data-slot="group"]')!.children;

				expect(count!.getBoundingClientRect().width).toBe(first!.getBoundingClientRect().width);
				expect(count!.getBoundingClientRect().height).toBe(first!.getBoundingClientRect().height);
				expect(getComputedStyle(count!).fontSize).toBe(getComputedStyle(first!).fontSize);
			});

			test(`keeps ${size} initials clear of the next box`, () => {
				let boxes = [...mount(stack(size)).querySelector('[data-slot="group"]')!.children];

				for (let index = 0; index < INITIALS.length; index++) {
					let range = document.createRange();
					range.selectNodeContents(boxes[index]!.querySelector('[data-slot="fallback"]')!);
					expect(range.getBoundingClientRect().right, INITIALS[index]).toBeLessThanOrEqual(
						boxes[index + 1]!.getBoundingClientRect().left,
					);
				}
			});
		}
	});
}
