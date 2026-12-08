/**
 * Renders `LinkHost` in a real browser: it reads the host without `www.`, keeps a malformed
 * address readable, opens with `rel="noreferrer"`, lets children replace the text, and holds
 * host and arrow on one line even in a column too narrow for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { LinkHost, linkHost } from "./link-host.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the link. */
function mount(node: Parameters<typeof render>[0], width = 400): HTMLAnchorElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("a")!;
}

describe("linkHost", () => {
	test("drops a leading www. and the path", () => {
		expect(linkHost("https://www.example.com/a/b?c=d")).toBe("example.com");
		expect(linkHost("https://docs.example.org/")).toBe("docs.example.org");
	});

	test("returns an address that does not parse as given", () => {
		expect(linkHost("/notes/local")).toBe("/notes/local");
	});
});

describe("LinkHost", () => {
	test("links to the address, named by its host, with a decorative arrow", () => {
		let link = mount(<LinkHost href="https://www.example.com/essay" />);
		expect(link.getAttribute("href")).toBe("https://www.example.com/essay");
		expect(link.getAttribute("rel")).toBe("noreferrer");
		expect(link.textContent).toBe("example.com");
		expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
	});

	test("keeps a caller's rel and shows children in place of the host", () => {
		let link = mount(
			<LinkHost href="https://example.com" rel="external">
				Visit example.com
			</LinkHost>,
		);
		expect(link.getAttribute("rel")).toBe("external");
		expect(link.textContent).toBe("Visit example.com");
	});

	test("keeps host and arrow on one line in a column narrower than both", () => {
		for (let variant of ["plain", "chip"] as const) {
			let link = mount(
				<LinkHost href="https://www.a-rather-long-hostname.example.com/" variant={variant} />,
				40,
			);
			let arrow = link.querySelector("svg")!.getBoundingClientRect();
			let box = link.getBoundingClientRect();
			expect(getComputedStyle(link).whiteSpace).toBe("nowrap");
			expect(arrow.top, variant).toBeGreaterThanOrEqual(box.top);
			expect(arrow.bottom, variant).toBeLessThanOrEqual(box.bottom);
			expect(box.height, variant).toBeLessThan(40);
			mounted?.cleanup();
			document.body.replaceChildren();
		}
	});

	test("draws the chip variant as a bordered pill", () => {
		let link = mount(<LinkHost href="https://example.com" variant="chip" />);
		let style = getComputedStyle(link);
		expect(style.borderTopWidth).toBe("1px");
		expect(parseFloat(style.borderTopLeftRadius)).toBeGreaterThan(8);
	});
});

describe("LinkHost data-slot", () => {
	test("a caller's data-slot wins on the link", () => {
		let link = mount(<LinkHost href="https://www.example.com/a" data-slot="bookmark-host" />);
		expect(link.getAttribute("data-slot")).toBe("bookmark-host");
	});
});
