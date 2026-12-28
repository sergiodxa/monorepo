/**
 * The memorial of the church, in every language: what is told of a whole life, of a grave from
 * before the memorial and of each thing that ends one, and what it says while nobody is on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { FoeBlow } from "~/app/services/game/last-blow";
import type { Departed } from "~/app/services/game/world/memorial";

import { startingGear } from "~/app/services/game/gear";
import { trapBlow } from "~/app/services/game/last-blow";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { SPECIES } from "~/app/services/game/types";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { blowText } from "~/app/services/play/memorial-words";

import { MemorialMenu } from "./memorial-menu";

/** A blow of a foe, a plain skeleton unless it says otherwise. */
function blowBy(change: Partial<FoeBlow> = {}): FoeBlow {
	let plain = {
		id: 1,
		species: "skeleton",
		strong: false,
		rare: false,
		isChampion: false,
	} as const;
	return { by: "foe", ...plain, ...change };
}

/** Somebody with everything known. */
const KNOWN: Departed = {
	run: "known",
	seed: 4821,
	floor: 12,
	day: 23,
	god: "neith",
	deepest: 14,
	level: 9,
	look: DEFAULT_LOOK,
	gear: startingGear(),
	blow: blowBy({ strong: true }),
};

/** Somebody only a grave remembers. */
const OLD: Departed = {
	run: "old",
	seed: 77,
	floor: 3,
	day: 5,
	god: null,
	deepest: null,
	level: null,
	look: null,
	gear: null,
	blow: null,
};

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	/** The memorial as the page gets it, with the pointer on somebody. */
	function read(entries: Departed[], chosen: Departed | null): Promise<string> {
		return renderToString(
			<MemorialMenu
				id="memorial"
				t={t}
				entries={entries}
				chosen={chosen}
				pictures={null}
				arms={null}
			/>,
		);
	}

	test("tells a whole life", async () => {
		let html = await read([KNOWN, OLD], KNOWN);
		for (let words of [
			"Neith",
			t("growth.level", { level: 9 }),
			t("story.memorial.reached"),
			">14<",
			t("story.memorial.floor", { floor: 12 }),
			">23<",
			blowText(t, KNOWN.blow!),
			">4821<",
		])
			expect(html).toContain(words);
		expect(html).not.toContain(t("story.memorial.old"));
	});

	test("tells only what a grave from before the memorial knows", async () => {
		let html = await read([OLD], OLD);
		for (let words of [
			t("games.godless"),
			t("story.memorial.floor", { floor: 3 }),
			">5<",
			t("story.memorial.old"),
		])
			expect(html).toContain(words);
		for (let words of [t("story.memorial.reached"), t("story.memorial.blow")])
			expect(html).not.toContain(words);
	});

	test("lists dozens of lives, with the pointer on the first one", async () => {
		let many = Array.from({ length: 60 }, (_, index) => ({ ...KNOWN, run: `run-${index}` }));
		let html = await read(many, many[0]!);
		expect(html.match(/name="departed"/g)).toHaveLength(60);
		expect(html.match(/ autofocus/g)).toHaveLength(1);
	});

	test("says so while nobody is on it", async () => {
		let html = await read([], null);
		expect(html).toContain(t("story.memorial.empty"));
		expect(html).toContain('value="back"');
	});

	test("has words for everything that ends a life", () => {
		let blows = [
			...SPECIES.map((species) => blowBy({ species })),
			...[true, false].flatMap((strong) => [
				blowBy({ strong, rare: true }),
				blowBy({ strong, isChampion: strong }),
			]),
			blowBy({ species: "spider", strong: true, isChampion: true }),
			trapBlow("spikes"),
			trapBlow("arrows"),
		];
		for (let blow of blows) expect(blowText(t, blow)).toMatch(/^\p{Lu}[\p{L}\p{P} ]+$/u);
	});
});

test("a boss goes by its name and its title, and a wanderer by its name alone", () => {
	let t = translatorFor("es");
	expect(blowText(t, blowBy({ species: "hydra", strong: true }))).toBe(
		"Lerna, la hidra de muchas cabezas",
	);
	expect(blowText(t, blowBy({ species: "bellringer", strong: true }))).toBe("Campanero");
	expect(blowText(t, blowBy({ species: "spider", strong: true, isChampion: true }))).toBe(
		"Araña, al mando de su sala",
	);
	expect(blowText(t, blowBy({ strong: true, rare: true }))).toBe("Esqueleto fuerte de otro color");
});
