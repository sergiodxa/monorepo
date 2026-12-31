/**
 * Holds a page's own name to the room it needs beside what shares its line, in a browser that
 * lays the header out at the widths a phone and a desktop give it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { Badge } from "@sdxc/ui";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { PageHeading as PageHeadingView } from "~/resources/components/page-heading";

import PageHeading from "~/resources/components/page-heading";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts a header in a pane `width` wide, named the way the app shell names its content. */
function mountHeading(width: string, props: PageHeadingView.Props) {
	mounted = render(
		<div
			style={{ inlineSize: width, containerType: "inline-size", containerName: "ui-app-content" }}
		>
			<PageHeading {...props} />
		</div>,
	);
	let title = mounted.container.querySelector<HTMLElement>("h1");
	if (!title) throw new Error("The header drew no name");
	return title;
}

/** The badge a feed wears once its last checks failed. */
const FAILING = (
	<Badge color="danger" variant="secondary">
		The last 6 checks failed, the site could not be reached
	</Badge>
);

/** Where a feed's name leads. */
const SITE = { href: "https://harbordaily.com", label: "Visit the site" };

describe("PageHeading", () => {
	test("keeps the name on one line above a long badge on a phone", () => {
		let title = mountHeading("358px", {
			heading: "Harbor Daily",
			headingLink: SITE,
			status: FAILING,
			description: "Checked 2 hours ago",
		});
		let badge = mounted?.container.querySelector('[data-slot="page-header-status"]');

		expect(title.getBoundingClientRect().height).toBeLessThan(40);
		expect(badge?.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			title.getBoundingClientRect().bottom,
		);
	});

	test("keeps the badge beside the name in a wide pane", () => {
		let title = mountHeading("1000px", { heading: "Harbor Daily", status: FAILING });
		let badge = mounted?.container.querySelector('[data-slot="page-header-status"]');

		expect(badge?.getBoundingClientRect().top).toBeLessThan(title.getBoundingClientRect().bottom);
	});

	test("keeps the outbound mark right after the last word of a name on two lines", () => {
		let title = mountHeading("358px", {
			heading: "The Atlas of Small Coastal Weather Stations and Tide Tables",
			headingLink: SITE,
		});
		let words = title.querySelector("a > span")?.getClientRects() ?? [];
		let lastLine = [...words].at(-1);
		let mark = title.querySelector("svg")?.getBoundingClientRect();

		expect(words.length).toBeGreaterThan(1);
		expect(mark?.left).toBeLessThan((lastLine?.right ?? 0) + 16);
		expect(mark?.bottom).toBeGreaterThan(lastLine?.top ?? Infinity);
	});
});
