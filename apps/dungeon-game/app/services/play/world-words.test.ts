/**
 * Every thing of the dungeon has its prompt and its button, and each piece of news has its words in
 * both languages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "~/app/services/game/engine";
import type { GameEvent } from "~/app/services/game/types";
import type { RoomKind, WorldFixture } from "~/app/services/game/world/types";

import { MOUNTS } from "~/app/services/game/mounts/kinds";

import { LANGUAGES, translatorFor } from "./language";
import { isOfWorld, legendOf, WORLD_USES, worldNotice, worldPrompt } from "./world-words";

/** A game that just reached a room of a kind. */
function gameIn(kind: RoomKind): Game {
	return {
		floor: 16,
		room: { world: { kind, stratum: "forest", style: "forest" } },
		seed: 4242,
		progress: { deepest: 20, god: "tyr", world: { blessing: { god: "tyr" } } },
	} as unknown as Game;
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test("everything of the dungeon has its prompt", () => {
		for (let kind of Object.keys(WORLD_USES) as WorldFixture["kind"][]) {
			let text = worldPrompt(t, { kind, x: 0, y: 0 });
			expect(text).not.toMatch(/story|\{/);
		}
	});

	test("news of an animal say which one it is", () => {
		let engine = gameIn("entrance");
		for (let kind of ["mount-found", "mount-fled", "mount-back", "mount-chosen"] as const) {
			let texts = MOUNTS.map((mount) => worldNotice(engine, { kind, mount })?.(t));
			expect(new Set(texts).size).toBe(MOUNTS.length);
		}
	});

	test("every piece of news has its words", () => {
		let kinds = [
			"arrived",
			"shut",
			"unshut",
			"boss",
			"guarded",
			"boss-gone",
			"golden",
			"spores",
			"sheltered",
			"blessed",
			"unblessed",
		] as const satisfies ReadonlyArray<GameEvent["kind"]>;
		for (let kind of kinds) {
			let text = worldNotice(gameIn("entrance"), { kind })?.(t);
			expect(text).toBeTruthy();
			expect(text).not.toMatch(/story|world\.|\{/);
		}
	});
});

test("arriving says what kind of place it is, and leaves a camp to its own words", () => {
	let t = translatorFor("en");
	let said = (kind: RoomKind) => worldNotice(gameIn(kind), { kind: "arrived" })?.(t) ?? null;

	expect(said("entrance")).toBe("Floor 16. The buried forest.");
	expect(said("city")).toContain("city");
	expect(said("safe")).toContain("people");
	expect(said("camp")).toBeNull();
});

test("a boss is announced as a beast, and the one who guards the door only speaks", () => {
	let t = translatorFor("en");

	expect(worldNotice(gameIn("boss"), { kind: "boss" })?.(t)).toBe(t("story.notices.boss"));
	expect(worldNotice(gameIn("threshold"), { kind: "boss" })).toBeNull();
});

test("a stratum tells its rule on its first floor, until the character has gone past it", () => {
	let t = translatorFor("en");
	let said = (floor: number, deepest: number, charted = 0) => {
		let engine = gameIn("entrance");
		Object.assign(engine, { floor, progress: { deepest, world: { charted } } });
		return worldNotice(engine, { kind: "arrived" })?.(t);
	};
	let rule = t("story.strata.forest.rule");

	expect(said(16, 16)).toBe(`Floor 16. The buried forest. ${rule}`);
	expect(said(1, 1)).toContain(rule);
	expect(said(16, 20)).toBe("Floor 16. The buried forest.");
	expect(said(17, 17)).toBe("Floor 17. The buried forest.");
	expect(said(23, 23, 22)).toContain(rule);
});

test("the town tells a story only when there is one to tell", () => {
	let t = translatorFor("en");

	expect(legendOf(t, { person: "neighbor-1", line: 0, fragment: "legend-1" })).toContain("Noa");
	expect(legendOf(t, { person: "neighbor-1", line: 0 })).toBeNull();
});

test("a door of the town is not of the dungeon", () => {
	expect(isOfWorld({ kind: "door", x: 0, y: 0 })).toBe(false);
});
