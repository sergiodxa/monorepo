/**
 * Renders `LinkGraph` in a real browser: every note is a link placed where the caller says or
 * where the layout puts it, the same way every time, inside the drawing; links draw once per
 * pair, and the ring shows on the current note.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { LinkGraph } from "./link-graph.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** A note, as an app's garden might store one. */
interface Note {
	slug: string;
	title: string;
	at?: LinkGraph.Point;
}

const NOTES: Note[] = [
	{ slug: "index-cards", title: "Index cards" },
	{ slug: "spaced-practice", title: "Spaced practice for languages" },
	{ slug: "signatures", title: "Signatures" },
	{ slug: "grain", title: "Grain direction" },
	{ slug: "levain", title: "Levain hydration" },
];

const LINKS: LinkGraph.Link[] = [
	{ from: "index-cards", to: "spaced-practice" },
	{ from: "spaced-practice", to: "index-cards" },
	{ from: "index-cards", to: "signatures" },
	{ from: "grain", to: "levain" },
	{ from: "grain", to: "nowhere" },
];

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts a graph of `notes` `width` pixels wide and returns its root. */
function mount(notes: readonly Note[] = NOTES, width = 600): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<LinkGraph
			items={notes}
			links={LINKS}
			idOf={(note) => note.slug}
			positionOf={(note) => note.at}
			aria-label="The garden's notes and the links between them"
		>
			{(note) => (
				<LinkGraph.Node
					href={`/garden/${note.slug}`}
					aria-current={note.slug === "grain" ? "page" : undefined}
				>
					<LinkGraph.Label>{note.title}</LinkGraph.Label>
				</LinkGraph.Node>
			)}
		</LinkGraph>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[data-slot=link-graph]")!;
}

/** Each note's translate, by its link's address. */
function places(root: HTMLElement): Map<string, string> {
	return new Map(
		[...root.querySelectorAll<SVGGElement>("[data-slot=link-graph-place]")].map((place) => [
			place.querySelector("a")!.getAttribute("href")!,
			place.getAttribute("transform")!,
		]),
	);
}

describe("LinkGraph", () => {
	test("is a named group whose notes are links named by their titles", () => {
		let root = mount();
		expect(root.getAttribute("role")).toBe("group");
		let links = [...root.querySelectorAll<SVGAElement>("[data-slot=link-graph-node]")];
		expect(links).toHaveLength(5);
		expect(links[0]!.getAttribute("href")).toBe("/garden/index-cards");
		expect(links[0]!.textContent).toBe("Index cards");
	});

	test("draws one link per pair of notes and drops links to unknown notes", () => {
		let root = mount();
		expect(root.querySelectorAll("[data-slot=link-graph-edges] path")).toHaveLength(3);
		expect(root.querySelector("[data-slot=link-graph-edges]")!.getAttribute("aria-hidden")).toBe(
			"true",
		);
	});

	test("lays the notes out the same way every time, apart and inside the drawing", () => {
		let first = places(mount());
		document.body.replaceChildren();
		let root = mount();
		expect(places(root)).toEqual(first);

		let svg = root.querySelector("svg")!.getBoundingClientRect();
		let dots = [...root.querySelectorAll<SVGCircleElement>("[data-slot=link-graph-dot]")].map(
			(dot) => dot.getBoundingClientRect(),
		);
		for (let dot of dots) {
			expect(dot.left).toBeGreaterThanOrEqual(svg.left);
			expect(dot.right).toBeLessThanOrEqual(svg.right);
			expect(dot.top).toBeGreaterThanOrEqual(svg.top);
			expect(dot.bottom).toBeLessThanOrEqual(svg.bottom);
		}
		for (let a = 0; a < dots.length; a++) {
			for (let b = a + 1; b < dots.length; b++) {
				let distance = Math.hypot(dots[a]!.x - dots[b]!.x, dots[a]!.y - dots[b]!.y);
				expect(distance).toBeGreaterThan(dots[a]!.width);
			}
		}
	});

	test("places a note where the caller says", () => {
		let notes = NOTES.map((note, index) => ({ ...note, at: { x: 100 + index * 80, y: 120 } }));
		let root = mount(notes);
		expect(places(root).get("/garden/index-cards")).toBe("translate(100 120)");
		expect(places(root).get("/garden/levain")).toBe("translate(420 120)");
	});

	test("breaks a long title onto two lines", () => {
		let root = mount();
		let labels = [...root.querySelectorAll("[data-slot=link-graph-label]")];
		expect(labels[0]!.querySelectorAll("tspan")).toHaveLength(1);
		expect(labels[1]!.querySelectorAll("tspan")).toHaveLength(2);
	});

	test("shows the ring on the current note only", () => {
		let root = mount();
		let rings = [...root.querySelectorAll<SVGCircleElement>("[data-slot=link-graph-ring]")];
		expect(rings.map((ring) => getComputedStyle(ring).opacity)).toEqual(["0", "0", "0", "1", "0"]);
	});

	test("sets labels larger in the drawing when it is scaled down to a phone", () => {
		let wide = mount(NOTES, 600).querySelector("[data-slot=link-graph-label]")!;
		let wideSize = parseFloat(getComputedStyle(wide).fontSize);
		document.body.replaceChildren();
		let narrow = mount(NOTES, 340).querySelector("[data-slot=link-graph-label]")!;
		expect(parseFloat(getComputedStyle(narrow).fontSize)).toBeGreaterThan(wideSize);
	});
});

describe("LinkGraph faded nodes", () => {
	/** Mounts two linked notes, the second one faded, and returns the second's link. */
	function mountFaded(): SVGAElement {
		let host = document.createElement("div");
		host.style.width = "600px";
		host.style.setProperty("--ui-link-graph-label-halo", "rgb(250, 240, 230)");
		document.body.appendChild(host);
		render(
			<LinkGraph
				items={NOTES.slice(0, 2)}
				links={LINKS}
				idOf={(note) => note.slug}
				aria-label="Notes"
			>
				{(note) => (
					<LinkGraph.Node href={`/garden/${note.slug}`} faded={note.slug === "spaced-practice"}>
						<LinkGraph.Label>{note.title}</LinkGraph.Label>
					</LinkGraph.Node>
				)}
			</LinkGraph>,
			{ container: host },
		);
		return host.querySelector<SVGAElement>("[data-faded]")!;
	}

	test("veils its node with the page colour and leaves the node itself opaque", () => {
		let node = mountFaded();
		let dot = node.querySelector("[data-slot=link-graph-dot]")!;
		let veil = node.lastElementChild!;
		expect([getComputedStyle(node).opacity, getComputedStyle(dot).opacity]).toEqual(["1", "1"]);
		expect(getComputedStyle(veil).fill).toBe("rgb(250, 240, 230)");
		expect(Number(getComputedStyle(veil).opacity)).toBeCloseTo(0.7);
		expect(veil.getBoundingClientRect().width).toBeGreaterThanOrEqual(
			dot.getBoundingClientRect().width,
		);
	});

	test("fades a label's letters and keeps their halo solid", () => {
		let label = getComputedStyle(mountFaded().querySelector("[data-slot=link-graph-label]")!);
		expect([label.opacity, label.fillOpacity, label.strokeOpacity]).toEqual(["1", "0.3", "1"]);
	});
});
