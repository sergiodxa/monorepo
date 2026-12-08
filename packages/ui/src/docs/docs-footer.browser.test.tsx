/**
 * Renders the docs footer in a real browser: the closing pieces over the legal row, the
 * links as a named landmark, and the parts left out drawing no empty box.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { DocsFooter } from "./docs-footer.js";

import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 720): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

describe("DocsFooter", () => {
	test("stacks the closing pieces over the legal line and the named links", () => {
		let host = mount(
			<DocsFooter>
				<DocsFooter.Content>
					<p id="byline">Written by the Acme team.</p>
				</DocsFooter.Content>
				<DocsFooter.Meta>
					<DocsFooter.Legal>© 2026 Acme</DocsFooter.Legal>
					<DocsFooter.Links aria-label="Site">
						<DocsFooter.Link href="/privacy">Privacy</DocsFooter.Link>
						<DocsFooter.Link href="/terms">Terms</DocsFooter.Link>
					</DocsFooter.Links>
				</DocsFooter.Meta>
			</DocsFooter>,
		);
		let byline = host.querySelector("#byline")!.getBoundingClientRect();
		let legal = host.querySelector('[data-slot="docs-footer-legal"]')!.getBoundingClientRect();
		let nav = host.querySelector('nav[aria-label="Site"]')!;

		expect(legal.top).toBeGreaterThan(byline.bottom);
		expect([...nav.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual([
			"/privacy",
			"/terms",
		]);
		expect(nav.getBoundingClientRect().right).toBeCloseTo(
			host.querySelector("footer")!.getBoundingClientRect().right,
			0,
		);
	});

	test("draws only the link row when the page has no closing pieces", () => {
		let host = mount(
			<DocsFooter>
				<DocsFooter.Meta>
					<DocsFooter.Links aria-label="Site">
						<DocsFooter.Link href="/privacy">Privacy</DocsFooter.Link>
					</DocsFooter.Links>
				</DocsFooter.Meta>
			</DocsFooter>,
		);

		expect(host.querySelector("footer")!.children).toHaveLength(1);
		expect(host.querySelector('[data-slot="docs-footer-legal"]')).toBeNull();
	});

	test("draws a link alone as a muted anchor in a list item", () => {
		let host = mount(
			<ul>
				<DocsFooter.Link href="/status">Status</DocsFooter.Link>
			</ul>,
		);

		expect(host.querySelector("li > a")!.textContent).toBe("Status");
	});
});
