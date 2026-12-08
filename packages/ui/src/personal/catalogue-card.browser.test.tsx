/**
 * Renders `CatalogueCard` in a real browser: the parts sit on the card's ruling, the heading
 * follows the ambient heading level, the facts are indented, and the note reads in the accent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { CatalogueCard } from "./catalogue-card.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` 480px wide and returns the card. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "480px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("[data-slot=catalogue-card]")!;
}

/** A typed card with every part. */
function card() {
	return (
		<CatalogueCard>
			<CatalogueCard.Call>
				<span>FEN 26·312</span>
				<span>Winter shelf</span>
			</CatalogueCard.Call>
			<CatalogueCard.Heading>FENWICK, Ada.</CatalogueCard.Heading>
			<CatalogueCard.Body>The Weather in the House. 2026. 312 pp.</CatalogueCard.Body>
			<CatalogueCard.Note>Read it a chapter a night.</CatalogueCard.Note>
		</CatalogueCard>
	);
}

describe("CatalogueCard", () => {
	test("types every part in one monospaced face on the line height", () => {
		let root = mount(card());
		let body = root.querySelector("[data-slot=catalogue-card-body]")!;
		expect(getComputedStyle(root).fontFamily).toMatch(/mono|Menlo|Courier/i);
		expect(getComputedStyle(body).lineHeight).toBe("25.6px");
		expect(getComputedStyle(root).backgroundImage).toContain("repeating-linear-gradient");
	});

	test("spreads the call line to either end", () => {
		let call = mount(card()).querySelector("[data-slot=catalogue-card-call]")!;
		let [start, end] = [...call.children];
		expect(end!.getBoundingClientRect().right).toBeCloseTo(call.getBoundingClientRect().right, 0);
		expect(start!.getBoundingClientRect().left).toBeCloseTo(call.getBoundingClientRect().left, 0);
	});

	test("renders the heading at the ambient level", () => {
		let root = mount(<HeadingScope level={3}>{card()}</HeadingScope>);
		expect(root.querySelector("[data-slot=catalogue-card-heading]")?.tagName).toBe("H3");
	});

	test("indents the facts and sets the note a line below in italic", () => {
		let root = mount(card());
		let heading = root.querySelector("[data-slot=catalogue-card-heading]")!;
		let body = root.querySelector("[data-slot=catalogue-card-body]")!;
		let note = root.querySelector("[data-slot=catalogue-card-note]")!;
		expect(body.getBoundingClientRect().left).toBe(heading.getBoundingClientRect().left);
		expect(Number.parseFloat(getComputedStyle(body).paddingInlineStart)).toBeGreaterThan(10);
		expect(getComputedStyle(note).marginBlockStart).toBe("25.6px");
		expect(getComputedStyle(note).fontStyle).toBe("italic");
	});
});
