/**
 * Tests for the places a note names: which lines count, and that each found address keeps
 * the note's wording while an address Maps cannot place stays off the map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { notePlaces, placeLines } from "./note-places";

test("only lines that start with the pin name places", () => {
	let body = "Trip\n📍 Ferry Building, San Francisco\n  📍Alcatraz  \nnot 📍 this\n📍";

	expect(placeLines(body)).toEqual(["Ferry Building, San Francisco", "Alcatraz"]);
});

test("found addresses keep the note's wording and missing ones are dropped", async () => {
	let native = stubNative({
		"maps.geocode": (args) => ({
			value:
				args.address === "Alcatraz"
					? [{ name: "Alcatraz Island", latitude: 37.82, longitude: -122.42, address: "" }]
					: [],
		}),
	});

	let places = await notePlaces("📍 Alcatraz\n📍 Nowhere at all", new AbortController().signal);
	native.restore();

	expect(places).toEqual([{ name: "Alcatraz", latitude: 37.82, longitude: -122.42 }]);
});
