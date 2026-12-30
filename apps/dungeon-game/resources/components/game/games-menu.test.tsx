/**
 * The list of the games tells each one from the others, in every language, and offers to delete only
 * what is there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";
import type { GamesNews, Place, Purpose } from "~/app/services/play/games";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { newWorld } from "~/app/services/game/world/memory";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { readyProgress } from "~/app/test/game";

import { GamesMenu } from "./games-menu";

/** A game with one life and cheats, a free place and one that cannot be read. */
function placesOf(): Place[] {
	let world = newWorld({ seed: 4, run: "one", hardcore: true });
	let progress: Progress = { ...readyProgress({ world }), god: "neith", day: 23, deepest: 14 };
	progress.cheats.used = true;
	return [
		{ slot: 1, kept: { seed: 4, look: DEFAULT_LOOK, progress, trip: null } },
		{ slot: 2, kept: null },
		{ slot: 3, kept: "broken" },
	];
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	/** The list as the page gets it. */
	function read(purpose: Purpose, news: GamesNews | null = null): Promise<string> {
		return renderToString(
			<GamesMenu
				id="games"
				t={t}
				places={placesOf()}
				portraitOf={() => null}
				purpose={purpose}
				news={news}
			/>,
		);
	}

	test("says the god, the level, the day, the deepest floor and the marks of a game", async () => {
		let html = await read("play");

		for (let words of [
			"Neith",
			t("growth.level", { level: 1 }),
			t("games.day", { day: 23 }),
			t("games.deepest", { floor: 14 }),
			t("story.hardcore.hardcore"),
			t("cheats.mark"),
			t("games.empty"),
			t("games.broken"),
		])
			expect(html).toContain(words);
	});

	test("says how to open a game from a later version", async () => {
		let html = await renderToString(
			<GamesMenu
				id="games"
				t={t}
				places={[{ slot: 1, kept: "newer" }]}
				portraitOf={() => null}
				purpose="play"
			/>,
		);

		expect(html).toContain(t("games.newer"));
		expect(html).toContain(t("games.newerNote"));
	});

	test("deletes only what is there, and nothing while choosing what to replace", async () => {
		let bins = (html: string) => [...html.matchAll(/data-erases="(\d)"/g)].map(([, slot]) => slot);

		expect(bins(await read("play"))).toEqual(["1", "3"]);
		expect(bins(await read("replace"))).toEqual([]);
		expect(await read("replace")).toContain(t("games.full"));
	});

	test("offers only the games there are to copy, and every place to one out of a file", async () => {
		let places = (html: string) => [...html.matchAll(/data-place="(\d)"/g)].map(([, slot]) => slot);

		expect(places(await read("copy"))).toEqual(["1"]);
		expect(places(await read("place"))).toEqual(["1", "2", "3"]);
		expect(await read("place")).not.toContain(t("games.emptyNote"));
		expect(await read("play")).toContain('value="copy-game"');
	});

	test("offers a file to a browser without games, which has none to copy", async () => {
		let html = await renderToString(
			<GamesMenu
				id="games"
				t={t}
				places={[{ slot: 1, kept: null }]}
				portraitOf={() => null}
				purpose="play"
			/>,
		);

		expect(html).toContain('value="place-game"');
		expect(html).not.toContain('value="copy-game"');
	});

	test.each(["broken", "newer", "ended", "full", "press", "copied", "placed"] as const)(
		"says in words that a file is %s",
		async (news) => {
			expect(await read("play", news)).toContain(t(`games.news.${news}`));
		},
	);
});
