/**
 * Browser tests for the admin lists' page row: it fits a phone however many pages there are,
 * where it says which page is open, and it shows the page numbers where a list is wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import type { AdminView } from "~/app/http/view-models/admin";

import ListPagination from "~/resources/views/admin/pagination";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** The longest row a list produces: both ends, both gaps, and numbers of three digits. */
const LONGEST: AdminView.Pagination = {
	label: "Pagination",
	previous: { label: "Previous", href: "?page=499" },
	next: { label: "Next", href: "?page=501" },
	pages: [
		{ type: "page", number: 1, href: "?page=1", current: false },
		{ type: "gap" },
		{ type: "page", number: 499, href: "?page=499", current: false },
		{ type: "page", number: 500, href: "?page=500", current: true },
		{ type: "page", number: 501, href: "?page=501", current: false },
		{ type: "gap" },
		{ type: "page", number: 999, href: "?page=999", current: false },
	],
	status: "Page 500 of 999",
	visible: true,
};

/** Mounts the row in a list `width` pixels wide and returns its navigation landmark. */
function mount(width: number): HTMLElement {
	result = render(
		<div style={{ inlineSize: `${width}px` }}>
			<ListPagination pagination={LONGEST} />
		</div>,
	);
	return result.container.querySelector("nav")!;
}

/** What a reader sees in the row, in order. */
function visible(nav: HTMLElement): string[] {
	return [...nav.querySelectorAll<HTMLElement>("li")]
		.filter((item) => item.getClientRects().length > 0)
		.map((item) => item.innerText.trim());
}

test.each([272, 326, 607])("fits a list %ipx wide, saying which page is open", (width) => {
	let nav = mount(width);

	expect(visible(nav)).toEqual(["Previous", "Page 500 of 999", "Next"]);
	expect(nav.scrollWidth).toBeLessThanOrEqual(width);
});

test.each([608, 900])("shows the page numbers in a list %ipx wide", (width) => {
	let nav = mount(width);

	expect(visible(nav)).toEqual(["Previous", "1", "…", "499", "500", "501", "…", "999", "Next"]);
	expect(nav.scrollWidth).toBeLessThanOrEqual(width);
});
