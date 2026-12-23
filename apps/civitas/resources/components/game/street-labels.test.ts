/**
 * Street labels: one per named stretch or numbered street, on its middle tile, turned along
 * north–south streets, with the name standing in for the number once a stretch has one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Roads, RoadSegment } from "~/app/services/simulation/road-graph";

import { localeFor } from "./language";
import { streetLabels } from "./street-labels";

/** A two-lane street segment from node `from` to `to` on `street`, named when `name` is given. */
function segment(id: string, from: string, to: string, street: string, name?: string): RoadSegment {
	return {
		id,
		from,
		to,
		via: [],
		design: "street-2",
		structure: "at-grade",
		owner: "g-city",
		street,
		...(name === undefined ? {} : { name }),
		flow: 0,
	};
}

/** An east–west street along row 5 split in two segments, and a north–south one on column 2. */
function grid(name?: string): Roads {
	return {
		nodes: {
			a: { id: "a", x: 0, y: 5, elevation: 0, design: "street-2" },
			b: { id: "b", x: 4, y: 5, elevation: 0, design: "street-2" },
			c: { id: "c", x: 8, y: 5, elevation: 0, design: "street-2" },
			d: { id: "d", x: 2, y: 0, elevation: 0, design: "street-2" },
			e: { id: "e", x: 2, y: 4, elevation: 0, design: "street-2" },
		},
		segments: {
			"rs-1": segment("rs-1", "a", "b", "eo-5", name),
			"rs-2": segment("rs-2", "b", "c", "eo-5", name),
			"rs-3": segment("rs-3", "d", "e", "ns-2"),
		},
	};
}

describe("streetLabels", () => {
	test("labels each numbered street once, on its middle tile, turning north–south ones", () => {
		let labels = streetLabels(localeFor("es"), grid());

		expect(labels).toHaveLength(2);
		expect(labels).toContainEqual({ text: "EO5", tile: { x: 4, y: 5 }, vertical: false });
		expect(labels.find((label) => label.text === "NS2")?.vertical).toBe(true);
	});

	test("shows a stretch's name in place of its number", () => {
		let labels = streetLabels(localeFor("es"), grid("Rivadavia"));

		expect(labels.map((label) => label.text).sort()).toEqual(["NS2", "Rivadavia"]);
	});
});
