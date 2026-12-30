/**
 * The life of a boss on the screen: only a boss that guards the stairs shows it, once it is awake, and it
 * stays apart from the rest of the status on every kind of screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Rival } from "~/app/services/game/rivals/state";
import type { FoeSpecies } from "~/app/services/game/types";

import { GUARDS } from "~/app/services/game/foes/bosses";
import { hordeShare } from "~/app/services/game/hordes/horde";
import { wakeTiamat } from "~/app/services/game/tiamat/fight";
import { isHead } from "~/app/services/game/tiamat/kinds";
import { GLYPHS } from "~/resources/art/pixel-font";

import { createFight } from "../../test/foes";

import { bossBarArea, bossNames, bossShown, bossTitleArea, namesIn, queenName } from "./boss-bar";
import { layHud, panelsOf, THUMBS } from "./hud-layout";
import { translatorFor } from "./language";
import { widthOf } from "./lettering";

/** A fight with a foe that has noticed the character, or not yet. */
function meet(species: FoeSpecies, awake = true) {
	return createFight([species], { awake, floor: 14 });
}

test("only a boss that guards stairs shows its life, and only once it is awake", () => {
	expect(bossShown(meet("minotaur"))?.species).toBe("minotaur");
	expect(bossShown(meet("minotaur", false))).toBeNull();
	expect(bossShown(meet("skeleton"))).toBeNull();
	expect(bossShown(meet("forerunner"))).toBeNull();
	let { room } = meet("minotaur");
	expect(bossShown({ place: "town", room })).toBeNull();
});

test("a horde shows how many are left of it from the moment it begins", () => {
	let game = meet("skeleton");
	let layout = layHud("wide", 427);
	expect(bossBarArea(game, layout)).toBeNull();
	let horde = { total: 100, left: 40, arrivals: [], front: [], back: [] };
	game.room.horde = { ...horde, hasBegun: false, wait: 0, rests: 0, raised: 0 };
	expect(bossBarArea(game, layout)).toBeNull();
	game.room.horde.hasBegun = true;
	expect(bossBarArea(game, layout)).not.toBeNull();
	expect(hordeShare(game.room)).toBe(0.4);
});

describe.each([
	["wide", 427],
	["wide", 300],
	["wide", 230],
	["sideways", 316],
	["sideways", 222],
	["upright", 146],
	["upright", 106],
] as const)("on a %s screen of %i units", (shape, width) => {
	let ground = { depth: shape === "upright" ? 190 : 130, unit: 3, home: 21 };
	let layout = layHud(shape, width, undefined, undefined, ground);
	let game = meet("minotaur");
	let room = game.room;
	game.rooms = Array.from({ length: 56 }, (_, id) => ({
		...room,
		id,
		at: { x: id % 8, y: Math.floor(id / 8) },
	}));

	test("the bar is inside and apart from the rest of the status", () => {
		let bar = bossBarArea(game, layout)!;
		expect(bar.left).toBeGreaterThanOrEqual(layout.foot.left);
		expect(bar.right).toBeLessThanOrEqual(layout.foot.right);
		for (let { bottom, left, right, top } of panelsOf(game, layout)) {
			let isApart =
				bar.right <= left || bar.left >= right || bar.bottom <= top || bar.top >= bottom;
			expect(isApart).toBe(true);
		}
	});

	test.each(["en", "es"] as const)("every name fits over it in %s", (language) => {
		let bar = bossBarArea(game, layout)!;
		let t = translatorFor(language);
		let shown = Object.entries(bossNames(t)).filter(([id]) => !isHead(id as FoeSpecies));
		for (let { name, title } of [...shown.map(([, names]) => names), queenName(t)]) {
			expect(widthOf(name) - 2).toBeLessThanOrEqual(bar.right - bar.left);
			for (let text of [name, title]) expect(text).toMatch(/^\p{Lu}/u);
			for (let letter of name + title) expect(GLYPHS).toHaveProperty([letter]);
		}
	});
});

describe("at the foot of the window", () => {
	let game = meet("fafnir");

	test("the bar lies low, over the near wall and off the face of a tall boss", () => {
		for (let [shape, width] of [
			["wide", 427],
			["sideways", 281],
			["upright", 130],
		] as const) {
			let layout = layHud(shape, width, undefined, undefined, { depth: 130, unit: 3, home: 0 });
			let bar = bossBarArea(game, layout)!;
			expect(bar.bottom).toBe(127);
			expect(bar.bottom - bar.top).toBeLessThanOrEqual(17);
		}
	});

	test("the bar stays between the thumbs and over the home bar of a phone", () => {
		let layout = layHud("sideways", 281, undefined, undefined, { depth: 130, unit: 3, home: 21 });
		let bar = bossBarArea(game, layout)!;
		expect(bar.left * 3).toBeGreaterThanOrEqual(THUMBS.left);
		expect((281 - bar.right) * 3).toBeGreaterThanOrEqual(THUMBS.right);
		expect(bar.bottom * 3).toBeLessThanOrEqual(390 - 21);
	});
});

describe("the title of a boss", () => {
	let layout = layHud("wide", 427);
	let names = bossNames(translatorFor("es"));

	test("shows for a moment as the boss wakes, in the place of its bar", () => {
		let game = meet("hydra");
		let bar = bossBarArea(game, layout)!;
		let row = bossTitleArea(game, { layout, names, time: 10 })!;
		expect(row.bottom).toBe(bar.bottom);
		expect(Math.abs(row.left + row.right - bar.left - bar.right)).toBeLessThanOrEqual(1);
		expect(row.lines.map(({ text }) => text)).toEqual([names.hydra.name, names.hydra.title]);
		expect(bossTitleArea(game, { layout, names, time: 13 })).toEqual(row);
		expect(bossTitleArea(game, { layout, names, time: 15 })).toBeNull();
	});

	test("goes alone on one line where a phone held sideways has no room for both", () => {
		let ground = { depth: 130, unit: 3, home: 0 };
		let sideways = layHud("sideways", 281, undefined, undefined, ground);
		for (let species of GUARDS) {
			let row = bossTitleArea(meet(species), { layout: sideways, names, time: 1 })!;
			expect(row.bottom - row.top, species).toBeLessThanOrEqual(11);
		}
	});

	test("gives its place to the bar at the first hit", () => {
		let game = meet("hydra");
		expect(bossTitleArea(game, { layout, names, time: 10 })).not.toBeNull();
		game.room.foes[0]!.life -= 1;
		expect(bossTitleArea(game, { layout, names, time: 10 })).toBeNull();
	});

	test("says what a slime that beat the character has become, under the name it took", () => {
		let game = meet("slime-king");
		game.room.foes[0]!.rival = "rival-1";
		let rival = { id: "rival-1", name: "Blub" } as Rival;
		game.progress = { ...game.progress, rivals: { made: 1, waiting: [rival] } };
		let own = namesIn(translatorFor("es"), game)["slime-king"];
		expect(own).toEqual({ name: "Blub", title: "Rey limo" });
	});

	test.each([
		["wide", 427],
		["sideways", 316],
		["upright", 146],
		["upright", 106],
	] as const)("every one has room on a %s screen", (shape, width) => {
		let screen = layHud(shape, width);
		for (let language of ["en", "es"] as const) {
			let written = bossNames(translatorFor(language));
			for (let species of GUARDS) {
				let game = meet(species);
				let row = bossTitleArea(game, { layout: screen, names: written, time: 1 });
				expect(row, `${language} ${species}`).not.toBeNull();
				expect(row!.bottom - row!.top).toBeLessThanOrEqual(shape === "wide" ? 11 : 33);
				expect(row!.left).toBeGreaterThanOrEqual(0);
				expect(row!.right).toBeLessThanOrEqual(width);
			}
		}
	});
});

describe("the bars of Tiamat", () => {
	let layout = layHud("wide", 427);

	/** Her lair, with her out of the circle. */
	function meetTiamat() {
		let game = createFight([], { floor: 89 });
		wakeTiamat(game, { kind: "circle", x: 320, y: 220 });
		return game;
	}

	test("take more room than one, and go by her name whichever head is fought", () => {
		let game = meetTiamat();
		let one = bossBarArea(meet("hydra"), layout)!;
		let three = bossBarArea(game, layout)!;
		expect(three.bottom - three.top).toBeGreaterThan(one.bottom - one.top);
		let shown = bossShown(game)!;
		let names = namesIn(translatorFor("es"), game);
		expect(names[shown.species as "tiamat-red"]).toEqual({
			name: "Tiamat",
			title: "La reina de los dragones",
		});
	});
});
