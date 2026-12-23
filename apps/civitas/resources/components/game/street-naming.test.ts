/**
 * Naming part of a street by dragging: only blocks of the picked street and owner join, the map
 * reads the new name before the drag ends, and the command names exactly the picked blocks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Roads, RoadSegment } from "~/app/services/simulation/road-graph";

import { localeFor } from "./language";
import { streetLabels } from "./street-labels";
import { extendNaming, namedRoads, namingCommand, startNaming } from "./street-naming";

/** A two-lane segment from node `from` to `to` on `street`, owned by `owner`. */
function segment(
	id: string,
	from: string,
	to: string,
	street: string,
	owner = "g-city",
): RoadSegment {
	return {
		id,
		from,
		to,
		via: [],
		design: "street-2",
		structure: "at-grade",
		owner,
		street,
		name: "Corrientes",
		flow: 0,
	};
}

/** Three blocks of EO5 along row 5, the last one the province's, and NS4 crossing at column 4. */
const ROADS: Roads = {
	nodes: {
		a: { id: "a", x: 0, y: 5, elevation: 0, design: "street-2" },
		b: { id: "b", x: 4, y: 5, elevation: 0, design: "street-2" },
		c: { id: "c", x: 8, y: 5, elevation: 0, design: "street-2" },
		d: { id: "d", x: 12, y: 5, elevation: 0, design: "street-2" },
		e: { id: "e", x: 4, y: 0, elevation: 0, design: "street-2" },
	},
	segments: {
		"rs-1": segment("rs-1", "a", "b", "eo-5"),
		"rs-2": segment("rs-2", "b", "c", "eo-5"),
		"rs-3": segment("rs-3", "c", "d", "eo-5", "g-province"),
		"rs-4": segment("rs-4", "e", "b", "ns-4"),
	},
};

describe("street naming", () => {
	test("picks the dragged blocks of the street once each, skipping crossing and foreign roads", () => {
		let naming = startNaming(ROADS.segments["rs-2"]!, "  Lavalle ");
		for (let id of ["rs-2", "rs-4", "rs-2", "rs-1", "rs-3"]) {
			naming = extendNaming(naming, ROADS.segments[id]);
		}

		expect(naming.segments).toEqual(["rs-2", "rs-1"]);
		expect(namingCommand("g-city", naming)).toEqual({
			type: "name-street",
			actor: "g-city",
			segments: ["rs-2", "rs-1"],
			name: "Lavalle",
		});
	});

	test("labels the picked blocks with the new name while the rest keep theirs", () => {
		let naming = extendNaming(
			startNaming(ROADS.segments["rs-1"]!, "Lavalle"),
			ROADS.segments["rs-1"],
		);
		let texts = streetLabels(localeFor("es"), namedRoads(ROADS, naming)).map((label) => label.text);

		expect(texts).toContain("Lavalle");
		expect(texts).toContain("Corrientes");
	});

	test("an empty name takes the blocks back to their number, and no blocks send nothing", () => {
		let naming = startNaming(ROADS.segments["rs-1"]!, "");

		expect(namingCommand("g-city", naming)).toBeNull();
		naming = extendNaming(naming, ROADS.segments["rs-1"]);
		expect(namedRoads(ROADS, naming).segments["rs-1"]?.name).toBeUndefined();
	});
});
