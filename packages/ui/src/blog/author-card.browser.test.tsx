/**
 * Renders `AuthorCard` and its parts in a real browser: a named landmark holding the author's
 * name, subtitle, bio and links, the portrait beside the details in a row and above them in a
 * stack, and a footer such as a sign-up form drawn across the card under both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, onTestFinished, test } from "vitest";

import { AuthorCard } from "./author-card.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` 560 pixels wide and returns its `<aside>`. */
function mount(node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "560px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("aside")!;
}

/** Mounts the full card: portrait, name, subtitle and bio, with `props` on the root. */
function card(props: Partial<AuthorCard.Props> = {}, footer?: RemixNode): HTMLElement {
	return mount(
		<AuthorCard {...props}>
			<AuthorCard.Portrait initials="AB" />
			<AuthorCard.Details>
				<AuthorCard.Name href="/about">Ada Byron</AuthorCard.Name>
				<AuthorCard.Subtitle>Editor</AuthorCard.Subtitle>
				<AuthorCard.Bio>
					Writes about engines, notation and the people who build both.
				</AuthorCard.Bio>
			</AuthorCard.Details>
			{footer === undefined ? null : <AuthorCard.Footer>{footer}</AuthorCard.Footer>}
		</AuthorCard>,
	);
}

/** A part of the card by its `data-slot`. */
function part(root: HTMLElement, slot: string): HTMLElement {
	return root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
}

describe("AuthorCard", () => {
	test("is a landmark named About the author, or by the caller's aria-label", () => {
		expect(card().getAttribute("aria-label")).toBe("About the author");
		mounted?.cleanup();
		document.body.replaceChildren();
		expect(card({ "aria-label": "Written by" }).getAttribute("aria-label")).toBe("Written by");
	});

	test("draws the name, subtitle and bio, and links the name when given an href", () => {
		let root = card();
		expect(part(root, "author-card-name").querySelector("a")?.getAttribute("href")).toBe("/about");
		expect(part(root, "author-card-name").textContent).toBe("Ada Byron");
		expect(part(root, "author-card-subtitle").textContent).toBe("Editor");
		expect(part(root, "author-card-bio").textContent).toContain("Writes about engines");
	});

	test("draws only the parts it is given, the details flush at the start without a portrait", () => {
		let root = mount(
			<AuthorCard>
				<AuthorCard.Details>
					<AuthorCard.Name>Ada Byron</AuthorCard.Name>
				</AuthorCard.Details>
			</AuthorCard>,
		);
		expect(part(root, "author-card-name").querySelector("a")).toBeNull();
		expect(root.querySelector('[data-slot="author-card-subtitle"]')).toBeNull();
		expect(root.querySelector('[data-slot="image-placeholder"]')).toBeNull();
		expect(part(root, "author-card-details").getBoundingClientRect().left).toBe(
			root.getBoundingClientRect().left,
		);
		expect(part(root, "author-card-details").getBoundingClientRect().width).toBe(
			root.getBoundingClientRect().width,
		);
	});

	test("lists the author's links on one row", () => {
		let root = mount(
			<AuthorCard>
				<AuthorCard.Details>
					<AuthorCard.Name>Ada Byron</AuthorCard.Name>
					<AuthorCard.Links>
						<AuthorCard.Link href="https://ada.example.com">Website</AuthorCard.Link>
						<AuthorCard.Link href="https://social.example.com/@ada">Mastodon</AuthorCard.Link>
					</AuthorCard.Links>
				</AuthorCard.Details>
			</AuthorCard>,
		);
		let links = [...part(root, "author-card-links").querySelectorAll("a")];
		expect(links.map((link) => link.textContent)).toEqual(["Website", "Mastodon"]);
		expect(links[0]!.getBoundingClientRect().top).toBeCloseTo(
			links[1]!.getBoundingClientRect().top,
			0,
		);
	});

	test("sets the portrait beside the details in a row, 1rem apart", () => {
		let root = card();
		let portrait = part(root, "author-card-portrait").getBoundingClientRect();
		let details = part(root, "author-card-details").getBoundingClientRect();
		expect(details.left - portrait.right).toBe(16);
		expect(details.top).toBe(portrait.top);
		expect(portrait.width).toBeGreaterThan(0);
	});

	test("sets the portrait 0.75rem above the details in a stack", () => {
		let root = card({ layout: "stack" });
		let portrait = part(root, "author-card-portrait").getBoundingClientRect();
		let details = part(root, "author-card-details").getBoundingClientRect();
		expect(details.top - portrait.bottom).toBe(12);
	});

	test("draws the footer under the details, across the card, in any order", () => {
		let root = mount(
			<AuthorCard>
				<AuthorCard.Footer>
					<form data-region="signup" style="block-size: 40px" />
				</AuthorCard.Footer>
				<AuthorCard.Portrait initials="AB" />
				<AuthorCard.Details>
					<AuthorCard.Name>Ada Byron</AuthorCard.Name>
					<AuthorCard.Bio>Writes about engines.</AuthorCard.Bio>
				</AuthorCard.Details>
			</AuthorCard>,
		);
		let form = root.querySelector('[data-region="signup"]')!.getBoundingClientRect();
		let details = part(root, "author-card-details").getBoundingClientRect();
		let portrait = part(root, "author-card-portrait").getBoundingClientRect();
		expect(details.left).toBeGreaterThan(portrait.right);
		expect(form.top).toBeGreaterThanOrEqual(details.bottom);
		expect(form.width).toBeCloseTo(root.getBoundingClientRect().width, 0);
	});

	test("opens on a rule when plain and sits on a tinted surface when tinted", () => {
		let plain = getComputedStyle(card());
		expect(plain.borderTopWidth).toBe("1px");
		expect(plain.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		mounted?.cleanup();
		document.body.replaceChildren();
		document.documentElement.style.setProperty("--ui-color-neutral-100", "rgb(240, 240, 240)");
		let tinted = getComputedStyle(card({ variant: "tinted" }));
		expect(tinted.borderTopWidth).toBe("0px");
		expect(tinted.backgroundColor).toBe("rgb(240, 240, 240)");
		expect(tinted.paddingTop).toBe("20px");
		document.documentElement.style.removeProperty("--ui-color-neutral-100");
	});
});

describe("AuthorCard parts", () => {
	test("draws a Portrait's children in place of the avatar, beside the details", () => {
		let root = mount(
			<AuthorCard>
				<AuthorCard.Portrait>
					<img data-region="photo" alt="" width={56} height={56} />
				</AuthorCard.Portrait>
				<AuthorCard.Details>
					<AuthorCard.Name>Ada Byron</AuthorCard.Name>
				</AuthorCard.Details>
			</AuthorCard>,
		);
		let portrait = part(root, "author-card-portrait");
		expect(portrait.querySelector('[data-region="photo"]')).not.toBeNull();
		expect(root.querySelector('[data-slot="image-placeholder"]')).toBeNull();
		let name = part(root, "author-card-name").getBoundingClientRect();
		expect(name.left).toBeGreaterThan(portrait.getBoundingClientRect().right);
	});

	test("restyles the name and the opening rule from the card's root", () => {
		let root = card({
			style: {
				"--ui-author-card-name-font-family": "serif",
				"--ui-author-card-name-font-size": "26px",
				"--ui-author-card-name-font-weight": "400",
				"--ui-author-card-rule-color": "rgb(1, 2, 3)",
				"--ui-author-card-rule-width": "4px",
			},
		});
		let name = getComputedStyle(part(root, "author-card-name"));
		expect(name.fontFamily).toBe("serif");
		expect(name.fontSize).toBe("26px");
		expect(name.fontWeight).toBe("400");
		let box = getComputedStyle(root);
		expect(box.borderTopColor).toBe("rgb(1, 2, 3)");
		expect(box.borderTopWidth).toBe("4px");
	});

	test("keeps the name semibold at the surrounding size by default", () => {
		let root = card();
		let name = getComputedStyle(part(root, "author-card-name"));
		expect(name.fontWeight).toBe("600");
		expect(name.fontSize).toBe(getComputedStyle(root).fontSize);
	});

	test("a caller's data-slot wins on the root and on a part, and keeps the layout", () => {
		let root = mount(
			<AuthorCard data-slot="post-author">
				<AuthorCard.Portrait data-slot="photo" initials="AB" />
				<AuthorCard.Details data-slot="about">
					<AuthorCard.Name>Ada Byron</AuthorCard.Name>
				</AuthorCard.Details>
			</AuthorCard>,
		);
		expect(root.getAttribute("data-slot")).toBe("post-author");
		let portrait = part(root, "photo").getBoundingClientRect();
		expect(part(root, "about").getBoundingClientRect().left).toBeGreaterThan(portrait.right);
	});
});

describe("AuthorCard link styles", () => {
	test("sets the links 1rem apart", () => {
		let root = mount(
			<AuthorCard>
				<AuthorCard.Details>
					<AuthorCard.Links>
						<AuthorCard.Link href="https://ada.example.com">Website</AuthorCard.Link>
						<AuthorCard.Link href="https://social.example.com/@ada">Mastodon</AuthorCard.Link>
					</AuthorCard.Links>
				</AuthorCard.Details>
			</AuthorCard>,
		);
		let [first, second] = [...part(root, "author-card-links").querySelectorAll("a")].map((link) =>
			link.getBoundingClientRect(),
		);
		expect(second!.left - first!.right).toBeCloseTo(16, 1);
	});

	test("draws a linked name in the colour of an unlinked one", () => {
		document.documentElement.style.setProperty("--ui-neutral-fg", "rgb(90, 90, 90)");
		document.documentElement.style.setProperty("--ui-neutral-fg-emphasis", "rgb(10, 10, 10)");
		onTestFinished(() => document.documentElement.removeAttribute("style"));
		let name = part(card(), "author-card-name");
		expect(getComputedStyle(name).color).toBe("rgb(10, 10, 10)");
		expect(getComputedStyle(name.querySelector("a")!).color).toBe("rgb(10, 10, 10)");
	});
});
