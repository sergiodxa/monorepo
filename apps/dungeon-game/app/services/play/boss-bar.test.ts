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
import { layHud, panelsOf } from "./hud-layout";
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
	let layout = layHud(shape, width);
	let game = meet("minotaur");
	let room = game.room;
	game.rooms = Array.from({ length: 56 }, (_, id) => ({
		...room,
		id,
		at: { x: id % 8, y: Math.floor(id / 8) },
	}));

	test("the bar is inside and apart from the rest of the status", () => {
		let bar = bossBarArea(game, layout)!;
		expect(bar.left).toBeGreaterThanOrEqual(0);
		expect(bar.right).toBeLessThanOrEqual(width);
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

test("the bar goes under a wide map that leaves the longest name no room beside it", () => {
	let layout = layHud("upright", 106);
	let game = meet("wight-king");
	let beside = bossBarArea(game, layout)!;
	let { room } = game;
	game.rooms = Array.from({ length: 8 }, (_, id) => ({ ...room, id, at: { x: id, y: 0 } }));
	let under = bossBarArea(game, layout)!;
	expect(under.top).toBeGreaterThanOrEqual(beside.top);
	expect(under.right - under.left).toBeGreaterThan(90);
});

describe("the title under the bar", () => {
	let layout = layHud("wide", 427);
	let names = bossNames(translatorFor("es"));

	test("stays for a moment as the boss wakes, in the middle under its bar", () => {
		let game = meet("hydra");
		let bar = bossBarArea(game, layout)!;
		let row = bossTitleArea(game, { layout, names, taken: null, time: 10 })!;
		expect(row.top).toBe(bar.bottom);
		expect(Math.abs(row.left + row.right - bar.left - bar.right)).toBeLessThanOrEqual(1);
		expect(bossTitleArea(game, { layout, names, taken: null, time: 13 })).toEqual(row);
		expect(bossTitleArea(game, { layout, names, taken: null, time: 15 })).toBeNull();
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
				let row = bossTitleArea(game, { layout: screen, names: written, taken: null, time: 1 });
				expect(row, `${language} ${species}`).not.toBeNull();
				expect(row!.lines.length).toBeLessThanOrEqual(shape === "upright" ? 2 : 1);
				expect(row!.left).toBeGreaterThanOrEqual(0);
				expect(row!.right).toBeLessThanOrEqual(width);
			}
		}
	});

	test("gives way to the faces of the companions", () => {
		let game = meet("minotaur");
		let bar = bossBarArea(game, layout)!;
		let taken = { ...bar, top: bar.bottom, bottom: bar.bottom + 14 };
		expect(bossTitleArea(game, { layout, names, taken, time: 1 })).toBeNull();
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
