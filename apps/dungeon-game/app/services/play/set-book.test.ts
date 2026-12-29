/**
 * What the inventory says of the sets: the ones begun wherever their pieces are kept, what is missing of each, and
 * when its power is working.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { readyProgress } from "~/app/test/game";
import { pieceNamed } from "~/app/test/named";

import { translatorFor } from "./language";
import { setNotes, setPage, setsBegun } from "./set-book";

test("a set is in the window from its first piece, wherever it is kept", () => {
	let progress = readyProgress();
	expect(setsBegun(progress)).toEqual([]);
	progress.chest.items.push(pieceNamed("orc-king-jewel"));
	progress.bag.items.push(pieceNamed("lich-head"));
	expect(setsBegun(progress)).toEqual(["lich", "orc-king"]);
});

test.each(["en", "es"] as const)("the window tells where each piece is, in %s", (locale) => {
	let t = translatorFor(locale);
	let progress = readyProgress();
	progress.gear.head = pieceNamed("lich-head") as typeof progress.gear.head;
	let page = setPage(t, progress, "lich");
	expect(page.pieces.map(({ state }) => state)).toEqual(["worn", "missing"]);
	expect(page).toMatchObject({ count: 1, isOn: false });
	expect(setNotes(t, progress, "lich-head")[0]).toContain(t("items.uniques.lich-jewel"));

	progress.bag.items.push(pieceNamed("lich-jewel"));
	expect(setPage(t, progress, "lich").pieces[1]?.state).toBe("owned");
	expect(setNotes(t, progress, "lich-head")).toEqual([t("sets.ready")]);

	progress.gear.accessory = pieceNamed("lich-jewel") as typeof progress.gear.accessory;
	expect(setPage(t, progress, "lich").isOn).toBe(true);
	expect(setNotes(t, progress, "lich-head")[0]).toContain(t("sets.gives.lich"));
	expect(setNotes(t, progress, "gram")).toEqual([]);
});
