/**
 * Lays a {@link DocsNotFound} out in a real browser and checks the query a 404 pre-fills:
 * the missing path as code that wraps at 320, the search slot, the start links under a
 * heading one level below the title, and {@link searchQueryFromPath}'s derivation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { facing, rightToLeft } from "../test/direction.js";

import { DocsNotFound, searchQueryFromPath } from "./docs-not-found.js";

import "../reset.css";
import "../theme.css";

/** A long address that has no break opportunity, as a mistyped slug often is. */
const LONG_PATH =
	"/docs/guides/configure-webhook-signatures-for-every-outbound-notification-channel";

/** Mounts a 404 for `path` in a host `width` pixels wide and returns the host. */
function mount(width: number, path = "/docs/guides/web-hooks"): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<DocsNotFound>
			<DocsNotFound.Header>
				<DocsNotFound.Eyebrow>404</DocsNotFound.Eyebrow>
				<DocsNotFound.Title>Page not found</DocsNotFound.Title>
				<DocsNotFound.Body>
					No page answers to this address. Search for it instead.
				</DocsNotFound.Body>
				<DocsNotFound.Path>{path}</DocsNotFound.Path>
			</DocsNotFound.Header>
			<DocsNotFound.Search>
				<input
					type="search"
					aria-label="Search the docs"
					value={searchQueryFromPath(path)}
					style="inline-size: 100%"
				/>
			</DocsNotFound.Search>
			<DocsNotFound.Links>
				<DocsNotFound.LinksTitle>Start from one of these</DocsNotFound.LinksTitle>
				<DocsNotFound.List>
					<DocsNotFound.Link href="/docs/quickstart">
						<DocsNotFound.LinkTitle>Quickstart</DocsNotFound.LinkTitle>
						<DocsNotFound.LinkDescription>Add your first monitor.</DocsNotFound.LinkDescription>
					</DocsNotFound.Link>
					<DocsNotFound.Link href="/docs/api/overview">
						<DocsNotFound.LinkTitle>API overview</DocsNotFound.LinkTitle>
					</DocsNotFound.Link>
				</DocsNotFound.List>
			</DocsNotFound.Links>
		</DocsNotFound>,
		{ container: host },
	);
	return host;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("searchQueryFromPath", () => {
	test.each([
		["/docs/guides/web-hooks", "web hooks"],
		["/docs/guides/web-hooks/", "web hooks"],
		["/docs/api/rate_limits.md?ref=nav#top", "rate limits"],
		["https://uptime.example.com/docs/status-pages", "status pages"],
		["/docs/caf%C3%A9-menu", "café menu"],
		["/docs/broken%E0%A4%A", "broken%E0%A4%A"],
		["/docs/sms+alerts", "sms alerts"],
		["/", ""],
		["", ""],
	])("derives %j as %j", (path, query) => {
		expect(searchQueryFromPath(path)).toBe(query);
	});
});

describe("DocsNotFound", () => {
	test("shows the missing path as code and the search pre-filled from it", () => {
		let host = mount(800);
		let code = host.querySelector('[data-slot="docs-not-found-path"]')!;
		expect(code.tagName).toBe("CODE");
		expect(code.textContent).toBe("/docs/guides/web-hooks");
		let input = host.querySelector<HTMLInputElement>('[data-slot="docs-not-found-search"] input')!;
		expect(input.value).toBe("web hooks");
	});

	test("outlines the title as h1 and the links block as h2", () => {
		let host = mount(800);
		let levels = Array.from(host.querySelectorAll("h1, h2, h3")).map((heading) => [
			heading.tagName,
			heading.textContent,
		]);
		expect(levels).toEqual([
			["H1", "Page not found"],
			["H2", "Start from one of these"],
		]);
	});

	test("makes each start link a whole-row target at least 44px tall", () => {
		let host = mount(800);
		let links = Array.from(host.querySelectorAll<HTMLElement>('[data-slot="docs-not-found-link"]'));
		expect(links.map((link) => link.getAttribute("href"))).toEqual([
			"/docs/quickstart",
			"/docs/api/overview",
		]);
		for (let link of links) {
			expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
		}
	});

	test("keeps a start link's arrow whole beside a description that wraps", () => {
		let host = mount(280);
		let arrows = [...host.querySelectorAll('[data-slot="docs-not-found-link"] svg')];
		expect(arrows.map((arrow) => arrow.getBoundingClientRect().width)).toEqual([14, 14]);
	});

	test("draws only the title and path when nothing else is written", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(
			<DocsNotFound>
				<DocsNotFound.Header>
					<DocsNotFound.Title>Page not found</DocsNotFound.Title>
					<DocsNotFound.Path>/docs/x</DocsNotFound.Path>
				</DocsNotFound.Header>
			</DocsNotFound>,
			{ container: host },
		);

		expect(host.querySelector('[data-slot="docs-not-found"]')!.children).toHaveLength(1);
		expect(host.querySelector("section")).toBeNull();
	});

	test("wraps a long path at 320 with nothing wider than the page", () => {
		let host = mount(320, LONG_PATH);
		let hostBox = host.getBoundingClientRect();
		expect(host.scrollWidth).toBeLessThanOrEqual(320);
		for (let element of Array.from(host.querySelectorAll("*"))) {
			expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(hostBox.right + 0.5);
		}
		let code = host.querySelector('[data-slot="docs-not-found-path"]')!;
		expect(code.getBoundingClientRect().height).toBeGreaterThan(30);
	});
});

describe("DocsNotFound path", () => {
	test.each(["light", "dark"])("stands off a page drawn in the tint, in %s", (scheme) => {
		let root = document.documentElement;
		root.className = scheme;
		for (let step of [50, 100, 900, 950]) {
			root.style.setProperty(`--ui-color-neutral-${step}`, `rgb(${step % 256} 0 0)`);
		}
		let ground = document.createElement("div");
		ground.style.backgroundColor = "var(--ui-neutral-bg-tint)";
		document.body.appendChild(ground);
		let chip = mount(800).querySelector('[data-slot="docs-not-found-path"]')!;
		let grounds = [ground, chip].map((element) => getComputedStyle(element).backgroundColor);
		root.className = "";
		root.removeAttribute("style");

		expect(grounds[1]).not.toBe("rgba(0, 0, 0, 0)");
		expect(grounds[1]).not.toBe(grounds[0]);
	});
});

describe("DocsNotFound right to left", () => {
	test("points a suggested page's arrow left", () => {
		rightToLeft();
		let arrow = mount(720).querySelector('[data-slot="docs-not-found-link"] svg')!;

		expect(facing(arrow, "right")).toBe("left");
	});
});
