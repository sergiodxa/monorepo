/**
 * Renders `AuthorCard` in a real browser: a named landmark with the author's name, role, bio
 * and links, the portrait beside the text in a row and above it in a stack, and children such
 * as a sign-up form drawn across the card under the text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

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

/** Mounts a card 560 pixels wide and returns its `<aside>`. */
function mount(props: Partial<AuthorCard.Props> = {}, children?: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "560px";
	document.body.appendChild(host);
	mounted = render(
		<AuthorCard
			name="Ada Byron"
			initials="AB"
			subtitle="Editor"
			bio="Writes about engines, notation and the people who build both."
			{...props}
		>
			{children}
		</AuthorCard>,
		{ container: host },
	);
	return host.querySelector("aside")!;
}

/** A part of the card by its `data-slot`. */
function part(card: HTMLElement, slot: string): HTMLElement {
	return card.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
}

describe("AuthorCard", () => {
	test("is a landmark named About the author, or by its label", () => {
		expect(mount().getAttribute("aria-label")).toBe("About the author");
		mounted?.cleanup();
		document.body.replaceChildren();
		expect(mount({ label: "Written by" }).getAttribute("aria-label")).toBe("Written by");
	});

	test("draws the name, role and bio, and links the name when given an href", () => {
		let card = mount({ href: "/about" });
		expect(part(card, "author-card-name").querySelector("a")?.getAttribute("href")).toBe("/about");
		expect(part(card, "author-card-name").textContent).toBe("Ada Byron");
		expect(part(card, "author-card-subtitle").textContent).toBe("Editor");
		expect(part(card, "author-card-bio").textContent).toContain("Writes about engines");
	});

	test("leaves out every optional part it is not given", () => {
		let card = mount({ subtitle: undefined, bio: undefined, initials: undefined });
		expect(part(card, "author-card-name").querySelector("a")).toBeNull();
		expect(card.querySelector('[data-slot="author-card-subtitle"]')).toBeNull();
		expect(card.querySelector('[data-slot="author-card-bio"]')).toBeNull();
		expect(card.querySelector('[data-slot="author-card-links"]')).toBeNull();
		expect(card.querySelector('[data-slot="image-placeholder"]')).toBeNull();
	});

	test("lists the author's links", () => {
		let card = mount({
			links: [
				{ label: "Website", href: "https://ada.example.com" },
				{ label: "Mastodon", href: "https://social.example.com/@ada" },
			],
		});
		let links = [...part(card, "author-card-links").querySelectorAll("a")];
		expect(links.map((link) => link.textContent)).toEqual(["Website", "Mastodon"]);
		expect(links[0]!.getBoundingClientRect().top).toBeCloseTo(
			links[1]!.getBoundingClientRect().top,
			0,
		);
	});

	test("sets the portrait beside the text in a row", () => {
		let card = mount();
		let portrait = card.querySelector('[data-slot="image-placeholder"]')!.getBoundingClientRect();
		let name = part(card, "author-card-name").getBoundingClientRect();
		expect(name.left).toBeGreaterThan(portrait.right);
		expect(portrait.width).toBeGreaterThan(0);
	});

	test("sets the portrait above the text in a stack", () => {
		let card = mount({ layout: "stack" });
		let portrait = card.querySelector('[data-slot="image-placeholder"]')!.getBoundingClientRect();
		let name = part(card, "author-card-name").getBoundingClientRect();
		expect(name.top).toBeGreaterThanOrEqual(portrait.bottom);
	});

	test("draws its children under the text, across the card", () => {
		let card = mount({}, <form data-region="signup" style="block-size: 40px" />);
		let form = card.querySelector('[data-region="signup"]')!.getBoundingClientRect();
		let body = part(card, "author-card-body").getBoundingClientRect();
		let box = card.getBoundingClientRect();
		expect(form.top).toBeGreaterThanOrEqual(body.bottom);
		expect(form.width).toBeCloseTo(box.width, 0);
	});

	test("opens on a rule when plain and sits on a tinted surface when tinted", () => {
		let plain = getComputedStyle(mount());
		expect(plain.borderTopWidth).toBe("1px");
		expect(plain.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		mounted?.cleanup();
		document.body.replaceChildren();
		document.documentElement.style.setProperty("--ui-color-neutral-100", "rgb(240, 240, 240)");
		let tinted = getComputedStyle(mount({ variant: "tinted" }));
		expect(tinted.borderTopWidth).toBe("0px");
		expect(tinted.backgroundColor).toBe("rgb(240, 240, 240)");
		expect(tinted.paddingTop).toBe("20px");
		document.documentElement.style.removeProperty("--ui-color-neutral-100");
	});
});

describe("AuthorCard additions", () => {
	test("draws a caller's portrait in place of the avatar, beside the text", () => {
		let card = mount({ portrait: <img data-region="photo" alt="" width={56} height={56} /> });
		let portrait = part(card, "author-card-portrait");
		expect(portrait.querySelector('[data-region="photo"]')).not.toBeNull();
		expect(card.querySelector('[data-slot="image-placeholder"]')).toBeNull();
		let name = part(card, "author-card-name").getBoundingClientRect();
		expect(name.left).toBeGreaterThan(portrait.getBoundingClientRect().right);
	});

	test("restyles the name and the opening rule from the card's root", () => {
		let card = mount({
			style: {
				"--ui-author-card-name-font-family": "serif",
				"--ui-author-card-name-font-size": "26px",
				"--ui-author-card-name-font-weight": "400",
				"--ui-author-card-rule-color": "rgb(1, 2, 3)",
				"--ui-author-card-rule-width": "4px",
			},
		});
		let name = getComputedStyle(part(card, "author-card-name"));
		expect(name.fontFamily).toBe("serif");
		expect(name.fontSize).toBe("26px");
		expect(name.fontWeight).toBe("400");
		let box = getComputedStyle(card);
		expect(box.borderTopColor).toBe("rgb(1, 2, 3)");
		expect(box.borderTopWidth).toBe("4px");
	});

	test("keeps the name semibold at the surrounding size by default", () => {
		let card = mount();
		let name = getComputedStyle(part(card, "author-card-name"));
		expect(name.fontWeight).toBe("600");
		expect(name.fontSize).toBe(getComputedStyle(card).fontSize);
	});

	test("a caller's data-slot wins on the root", () => {
		expect(
			mount({ "data-slot": "post-author" } as Partial<AuthorCard.Props>).getAttribute("data-slot"),
		).toBe("post-author");
	});
});
