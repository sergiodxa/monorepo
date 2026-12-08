/**
 * Renders `Breadcrumbs` in a real browser with its last segment as `Breadcrumbs.Current`: the
 * page the reader is on is plain text marked current, set as far from its separator as a link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Breadcrumbs } from "./breadcrumbs.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts a three-segment trail ending on the current page and returns its root. */
function mount(): HTMLElement {
	let host = document.createElement("div");
	host.style.setProperty("--ui-neutral-fg-emphasis", "rgb(10, 10, 10)");
	document.body.appendChild(host);
	render(
		<Breadcrumbs aria-label="Breadcrumb">
			<Breadcrumbs.List>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/">Home</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/garden">Garden</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Current>Index cards</Breadcrumbs.Current>
				</Breadcrumbs.Item>
			</Breadcrumbs.List>
		</Breadcrumbs>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[data-slot=breadcrumbs]")!;
}

describe("Breadcrumbs.Current", () => {
	test("marks the page the reader is on as current, without a link", () => {
		let current = mount().querySelector<HTMLElement>("[data-slot=current]")!;
		expect(current.tagName).toBe("SPAN");
		expect(current.getAttribute("aria-current")).toBe("page");
		expect(current.closest("a")).toBeNull();
	});

	test("keeps a link's padding and size, so the gap after a separator matches", () => {
		let root = mount();
		let link = root.querySelectorAll<HTMLElement>("[data-slot=link]")[1]!;
		let current = root.querySelector<HTMLElement>("[data-slot=current]")!;
		let linkStyle = getComputedStyle(link);
		let currentStyle = getComputedStyle(current);
		expect(currentStyle.paddingInlineStart).toBe(linkStyle.paddingInlineStart);
		expect(currentStyle.fontSize).toBe(linkStyle.fontSize);
		expect(Math.round(current.getBoundingClientRect().top)).toBe(
			Math.round(link.getBoundingClientRect().top),
		);
	});

	test("reads in the emphasis ink at medium weight", () => {
		let current = mount().querySelector<HTMLElement>("[data-slot=current]")!;
		expect(getComputedStyle(current).color).toBe("rgb(10, 10, 10)");
		expect(Number(getComputedStyle(current).fontWeight)).toBeGreaterThanOrEqual(500);
	});
});
