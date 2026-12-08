/**
 * Renders `Bookshelf` in a real browser: spines stand on the row's floor at their own height
 * and thickness, rows wrap at the row height so each lands on its own ledge, and a linked
 * spine is named by the text running up it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Bookshelf } from "./bookshelf.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` `width` pixels wide and returns the shelf. */
function mount(node: RemixNode, width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector<HTMLElement>("[data-slot=bookshelf]")!;
}

/** Six books 40px thick on 200px rows with a 10px ledge, the first linked. */
function shelf() {
	return (
		<Bookshelf
			aria-label="On the nightstand"
			style={{
				"--ui-bookshelf-row": "200px",
				"--ui-bookshelf-ledge": "10px",
				"--ui-bookshelf-gap": "0px",
			}}
		>
			{[0, 1, 2, 3, 4, 5].map((index) => (
				<Bookshelf.Book>
					<Bookshelf.Spine
						href={index === 0 ? "/books/weir" : undefined}
						cloth={index % 2 === 0 ? "rgb(30, 60, 50)" : "rgb(235, 225, 200)"}
						height={`${150 + index * 5}px`}
						thickness="40px"
					>
						<span>Book {index + 1}</span>
						<span>Vane</span>
					</Bookshelf.Spine>
				</Bookshelf.Book>
			))}
		</Bookshelf>
	);
}

describe("Bookshelf", () => {
	test("names the shelf and each linked spine by its text", () => {
		let list = mount(shelf(), 600);
		expect(list.tagName).toBe("UL");
		expect(list.getAttribute("aria-label")).toBe("On the nightstand");
		let link = list.querySelector("a")!;
		expect(link.getAttribute("href")).toBe("/books/weir");
		expect(link.textContent).toBe("Book 1Vane");
		expect(list.querySelectorAll("a")).toHaveLength(1);
	});

	test("stands each spine on the ledge at its own height and thickness", () => {
		let list = mount(shelf(), 600);
		let spines = [...list.querySelectorAll<HTMLElement>("[data-slot=bookshelf-spine]")];
		let top = list.getBoundingClientRect().top;
		for (let [index, spine] of spines.entries()) {
			let box = spine.getBoundingClientRect();
			expect(box.width).toBe(40);
			expect(box.height).toBe(150 + index * 5);
			expect(Math.round(box.bottom - top)).toBe(190);
		}
	});

	test("wraps onto rows a ledge apart, so each row stands on its own", () => {
		let list = mount(shelf(), 200);
		let bottoms = [...list.querySelectorAll("[data-slot=bookshelf-spine]")].map((spine) =>
			Math.round(spine.getBoundingClientRect().bottom - list.getBoundingClientRect().top),
		);
		expect(new Set(bottoms)).toEqual(new Set([190, 390]));
		expect(list.getBoundingClientRect().height).toBe(400);
		expect(getComputedStyle(list).backgroundImage).toContain("repeating-linear-gradient");
	});

	test("inks a dark cloth light and a light cloth dark", () => {
		let list = mount(shelf(), 600);
		let [dark, light] = [...list.querySelectorAll("[data-slot=bookshelf-spine]")].map(
			(spine) => getComputedStyle(spine).color,
		);
		expect(dark).not.toBe(light);
		let lightness = (color: string) => Number(/oklch\(([\d.]+)/.exec(color)?.[1] ?? Number.NaN);
		expect(lightness(dark!)).toBeGreaterThan(0.9);
		expect(lightness(light!)).toBeLessThan(0.3);
	});
});
