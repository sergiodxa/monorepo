/**
 * The map explains only the marks it has, in both languages, and opens on going back to the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import type { FloorMap } from "~/app/services/play/floor-map";

import { translatorFor } from "~/app/services/play/language";

import { MapMenu } from "./map-menu";

/** A floor with two rooms walked and one behind a door. */
const MAP: FloorMap = {
	width: 94,
	height: 16,
	ways: [{ x: 26, y: 6, width: 5, height: 4 }],
	rooms: [
		{ id: 0, state: "visited", marks: ["stairs-up"], x: 0, y: 0, width: 26, height: 16 },
		{ id: 1, state: "here", marks: ["bag"], x: 31, y: 0, width: 26, height: 16 },
		{ id: 2, state: "seen", marks: [], x: 62, y: 0, width: 26, height: 16 },
	],
};

/** The dialog as the page gets it. */
function mapIn(language: "en" | "es", map = MAP): Promise<string> {
	return renderToString(
		<MapMenu id="map" t={translatorFor(language)} floor={3} place="The abandoned mine" map={map} />,
	);
}

test("names what is on it", async () => {
	let html = await mapIn("en");
	expect(html).toMatch(/Map of floor .*3/);
	expect(html).toContain("The abandoned mine");
	expect(html).toMatch(/aria-label="[^"]*2[^"]* rooms explored"/);
	expect(html).toMatch(/Your bag[\s\S]*Way up/);
	expect(html).not.toMatch(/Campfire|Way down|Passage/);
});

test("says it in Spanish too, with one room alone", async () => {
	let html = await mapIn("es", { ...MAP, rooms: MAP.rooms.slice(1, 2) });
	expect(html).toMatch(/1[^"]* sala explorada"/);
	expect(html).not.toContain("Sin explorar");
});

test("opens on its only choice, which goes back", async () => {
	let buttons = (await mapIn("en")).match(/<button[^>]*>/g) ?? [];
	expect(buttons).toHaveLength(1);
	expect(buttons[0]).toMatch(/value="back"[^>]*autofocus|autofocus[^>]*value="back"/);
});
