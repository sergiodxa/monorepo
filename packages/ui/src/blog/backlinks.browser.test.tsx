/**
 * Renders `Backlinks` in a real browser: a section named by its title lists every linking
 * note drawn by the caller, and with no notes it draws no list and shows its empty line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { Backlinks } from "./backlinks.js";
import { GrowthStage } from "./growth-stage.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** A linking note, as an app's garden might store one. */
interface Note {
	slug: string;
	title: string;
	excerpt?: string;
}

const NOTES: Note[] = [
	{ slug: "index-cards", title: "Index cards", excerpt: "One idea per card, kept in a box." },
	{ slug: "spaced-practice", title: "Spaced practice" },
];

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts the backlinks of `notes` 320px wide and returns the section. */
function mount(notes: readonly Note[]): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "320px";
	document.body.appendChild(host);
	render(
		<HeadingScope level={3}>
			<Backlinks
				items={notes}
				renderItem={(note) => (
					<Backlinks.Item key={note.slug}>
						<GrowthStage stage="budding" variant="plain" aria-label="Budding" />
						<Backlinks.Link href={`/garden/${note.slug}`}>{note.title}</Backlinks.Link>
						{note.excerpt ? <Backlinks.Excerpt>{note.excerpt}</Backlinks.Excerpt> : null}
					</Backlinks.Item>
				)}
			>
				<Backlinks.Title>Linked from</Backlinks.Title>
				<Backlinks.Empty>Nothing links here yet.</Backlinks.Empty>
			</Backlinks>
		</HeadingScope>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[data-slot=backlinks]")!;
}

describe("Backlinks", () => {
	test("names the section by its title at the ambient heading level", () => {
		let section = mount(NOTES);
		let title = section.querySelector<HTMLElement>("[data-slot=backlinks-title]")!;
		expect(section.tagName).toBe("SECTION");
		expect(title.tagName).toBe("H3");
		expect(section.getAttribute("aria-labelledby")).toBe(title.id);
		expect(title.id).not.toBe("");
	});

	test("lists every linking note as the caller draws it, in order", () => {
		let section = mount(NOTES);
		let links = [...section.querySelectorAll<HTMLAnchorElement>("li [data-slot=backlinks-link]")];
		expect(links.map((link) => link.getAttribute("href"))).toEqual([
			"/garden/index-cards",
			"/garden/spaced-practice",
		]);
		expect(section.querySelector("[data-slot=backlinks-empty]")).toBeNull();
	});

	test("sets the glyph and link on one line and the excerpt under them", () => {
		let item = mount(NOTES).querySelector<HTMLElement>("[data-slot=backlinks-item]")!;
		let glyph = item
			.querySelector<HTMLElement>("[data-slot=growth-stage]")!
			.getBoundingClientRect();
		let link = item
			.querySelector<HTMLElement>("[data-slot=backlinks-link]")!
			.getBoundingClientRect();
		let excerpt = item
			.querySelector<HTMLElement>("[data-slot=backlinks-excerpt]")!
			.getBoundingClientRect();
		expect(glyph.right).toBeLessThanOrEqual(link.left);
		expect(Math.abs(glyph.top + glyph.height / 2 - (link.top + link.height / 2))).toBeLessThan(6);
		expect(excerpt.top).toBeGreaterThanOrEqual(link.bottom);
	});

	test("draws no list and shows the empty line when nothing links here", () => {
		let section = mount([]);
		expect(section.querySelector("ul")).toBeNull();
		expect(section.querySelector("[data-slot=backlinks-empty]")?.textContent).toBe(
			"Nothing links here yet.",
		);
	});
});
