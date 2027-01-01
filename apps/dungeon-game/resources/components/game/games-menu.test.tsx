/**
 * The list of the games tells each one from the others, in every language, marks the last one
 * played, and offers only what can be done with each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";
import type { Place, Purpose } from "~/app/services/play/games";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { newWorld } from "~/app/services/game/world/memory";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { readyProgress } from "~/app/test/game";

import { GamesMenu } from "./games-menu";

/** A game with one life and cheats, and one that cannot be read. */
function placesOf(): Place[] {
	let world = newWorld({ seed: 4, run: "one", hardcore: true });
	let progress: Progress = { ...readyProgress({ world }), god: "neith", day: 23, deepest: 14 };
	progress.cheats.used = true;
	return [
		{ slot: 12, kept: { seed: 4, look: DEFAULT_LOOK, progress, trip: null } },
		{ slot: 3, kept: "broken" },
	];
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	/** The list as the page gets it. */
	function read({
		isFull = false,
		places = placesOf(),
		purpose = "play",
	}: {
		isFull?: boolean;
		places?: Place[];
		purpose?: Purpose;
	}): Promise<string> {
		return renderToString(
			<GamesMenu id="games" t={t} places={places} last={12} purpose={purpose} isFull={isFull} />,
		);
	}

	test("says all there is to know of a game, and that it was the last one played", async () => {
		let html = await read({});

		for (let words of [
			"Neith",
			t("growth.level", { level: 1 }),
			t("games.day", { day: 23 }),
			t("games.deepest", { floor: 14 }),
			t("story.hardcore.hardcore"),
			t("cheats.mark"),
			t("games.broken"),
			t("title.new"),
		])
			expect(html).toContain(words);
		expect(html.split(`aria-label="${t("games.last")}"`)).toHaveLength(2);
		let facts = `${t("growth.level", { level: 1 })}. Neith. ${t("games.day", { day: 23 })}.`;
		expect(html).toContain(`aria-label="${facts} ${t("games.delete")}"`);
	});

	test("says of a damaged game only what is wrong with it", async () => {
		let html = await read({ places: [{ slot: 3, kept: "broken" }] });

		expect(html).toContain(t("games.broken"));
		expect(html).toContain(`aria-label="${t("games.delete")}"`);
		expect(html).toContain("data-face");
	});

	test("says how to open a game from a later version", async () => {
		let html = await read({ places: [{ slot: 1, kept: "newer" }] });

		expect(html).toContain(t("games.newer"));
		expect(html).toContain(t("games.newerNote"));
	});

	test("says that there is no room for another only when one was asked for", async () => {
		expect(await read({})).not.toContain(t("games.full"));
		expect(await read({ isFull: true })).toContain(t("games.full"));
	});

	test("offers only the games there are to copy, and nothing else to do with them", async () => {
		let numbers = (html: string, name: string) =>
			[...html.matchAll(new RegExp(`data-${name}="(\\d+)"`, "g"))].map(([, slot]) => slot);
		let [play, copy] = [await read({}), await read({ purpose: "copy" })];

		expect([numbers(play, "place"), numbers(play, "erases")]).toEqual([
			["12", "3"],
			["12", "3"],
		]);
		expect([numbers(copy, "place"), numbers(copy, "erases")]).toEqual([["12"], []]);
		expect(copy).not.toContain(t("title.new"));
	});
});
