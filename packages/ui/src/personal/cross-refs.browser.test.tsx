/**
 * Renders `CrossRefs` in a real browser: each related object is one link holding its kind,
 * title and reason, an empty list renders nothing, and `tilt` leans the labels alternately.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { CrossRefs } from "./cross-refs.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

interface Ref {
	href: string;
	kind: string;
	title: string;
	because: string;
}

/** Two related objects from other collections. */
const REFS: Ref[] = [
	{ href: "/records/miradouro", kind: "Records", title: "Miradouro", because: "Same fog." },
	{ href: "/keys/ferry", kind: "Keys", title: "The ferry key", because: "Same harbour." },
];

/** Mounts the list of `items` 600px wide and returns the host. */
function mount(items: readonly Ref[], tilt?: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "600px";
	document.body.appendChild(host);
	mounted = render(
		<CrossRefs items={items} tilt={tilt} aria-label="Kept near">
			{(ref) => (
				<CrossRefs.Item href={ref.href}>
					<CrossRefs.Kind>{ref.kind}</CrossRefs.Kind>
					<CrossRefs.Title>{ref.title}</CrossRefs.Title>
					<CrossRefs.Reason>{ref.because}</CrossRefs.Reason>
				</CrossRefs.Item>
			)}
		</CrossRefs>,
		{ container: host },
	);
	return host;
}

describe("CrossRefs", () => {
	test("links each related object as one label with its reason", () => {
		let host = mount(REFS);
		let links = [...host.querySelectorAll<HTMLAnchorElement>("ul > li > a")];
		expect(links.map((link) => link.getAttribute("href"))).toEqual([
			"/records/miradouro",
			"/keys/ferry",
		]);
		expect(links[0]!.textContent).toBe("RecordsMiradouroSame fog.");
		expect(
			getComputedStyle(links[0]!.querySelector("[data-slot=cross-refs-reason]")!).fontStyle,
		).toBe("italic");
	});

	test("renders nothing for an empty list", () => {
		expect(mount([]).querySelector("ul")).toBeNull();
	});

	test("leans the labels alternately when tilted", () => {
		let items = [...mount(REFS, 2).querySelectorAll("li")];
		expect(Number.parseFloat(getComputedStyle(items[0]!).rotate)).toBeCloseTo(2, 1);
		expect(Number.parseFloat(getComputedStyle(items[1]!).rotate)).toBeLessThan(0);
	});

	test("sets labels side by side when they fit", () => {
		let items = [...mount(REFS).querySelectorAll<HTMLElement>("li")];
		expect(items[1]!.offsetTop).toBe(items[0]!.offsetTop);
	});
});
