/**
 * What lies on the floor is drawn as what it is: pictures are kept by name, so two things share a name only
 * when they share a drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Item, UniqueId } from "~/app/services/game/types";
import type { Drawing } from "~/resources/art/item";

import { UNIQUE_PIECES } from "~/app/services/game/items";
import { pieceNamed } from "~/app/test/named";

import { iconFor } from "../items";

import { nameOf } from "./loot";

/** Every piece with a name, each followed by one of the same kind without it. */
const PIECES: ReadonlyArray<Item> = (Object.keys(UNIQUE_PIECES) as UniqueId[]).flatMap((name) => [
	pieceNamed(name),
	{ ...pieceNamed(name), unique: null },
]);

describe("what lies on the floor", () => {
	test("a common ring has a picture apart from the ring of a set", () => {
		let ofLoki = pieceNamed("loki-jewel");
		expect(nameOf({ ...ofLoki, unique: null })).not.toBe(nameOf(ofLoki));
	});

	test("only things with the same drawing share a picture", () => {
		let drawn = new Map<string, Drawing>();
		for (let item of PIECES) {
			let name = nameOf(item);
			let icon = iconFor(item);
			expect(drawn.get(name) ?? icon, name).toEqual(icon);
			drawn.set(name, icon);
		}
	});
});
