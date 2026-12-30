/**
 * What the neighbors say of a fight follows how it was won, comes only from a foe people hear about, lasts a
 * couple of days, and is never said twice by the same person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { FoeSpecies } from "../types";

import { arena, dummy, hold } from "../../../test/arena";
import { wounded } from "../../../test/named-fights";
import { inStreets, talkTo } from "../../../test/streets";

import type { Deed } from "./state";

import { REMARKS } from "./balance";

/** A fight with one foe that stands still, left open for the whole test. */
function fighting(species: FoeSpecies = "minotaur"): Game {
	return arena({}, [dummy(1, 90, 0, species)]);
}

/** Brings the foe down after some seconds, and answers how the town heard it was won. */
function win(game: Game, seconds: number): Deed["manners"] | null {
	hold(game, {}, seconds);
	let foe = game.room.foes[0]!;
	foe.armor.condition = 0;
	foe.life = 0.01;
	for (let i = 0; i < 20 && game.room.foes.includes(foe); i++) {
		game.strikeFoe(foe, { power: 90, direction: { x: 1, y: 0 } });
	}
	expect(game.room.foes).not.toContain(foe);
	return game.progress.neighborhood.deed?.manners ?? null;
}

describe("how a fight was won", () => {
	test("without a wound, and fast or not", () => {
		expect(win(fighting(), 1)).toEqual(["unhurt", "quick"]);
		expect(win(fighting(), REMARKS.quick + 2)).toEqual(["unhurt"]);
	});

	test("one wound from falling", () => {
		let game = fighting();
		game.hero.wounds = 1;
		hold(game, {}, 0.5);
		wounded(game);
		expect(win(game, REMARKS.quick + 2)).toEqual(["barely"]);
	});

	test("coming in hurt and taking nothing is still without a wound", () => {
		let game = fighting();
		game.hero.wounds = 2;
		expect(win(game, 1)).toEqual(["unhurt", "quick"]);
	});

	test("a common foe is nothing to talk about", () => {
		expect(win(fighting("skeleton"), 1)).toBeNull();
	});
});

/** A fight won, as the town heard of it. */
function deed(change: Partial<Deed> = {}): Deed {
	return { day: 6, floor: 4, manners: ["unhurt", "quick"], told: 0, ...change };
}

describe("what a neighbor says", () => {
	test("is how the fight went, one thing each, and never the same one again", () => {
		let game = inStreets();
		game.progress.neighborhood.deed = deed();
		expect(talkTo(game, "neighbor-1")?.town).toMatchObject({ kind: "remark", manner: "unhurt" });
		expect(talkTo(game, "neighbor-2")?.town).toMatchObject({ kind: "remark", manner: "quick" });
		expect(talkTo(game, "neighbor-3")?.town?.kind).not.toBe("remark");
		game.progress.neighborhood.deed = deed({ manners: ["unhurt"] });
		expect(talkTo(game, "neighbor-1")?.town?.kind).not.toBe("remark");
		expect(talkTo(game, "neighbor-3")?.town).toMatchObject({ manner: "unhurt", floor: 4 });
	});

	test("is left alone once it is old, and is only for neighbors", () => {
		let game = inStreets({ day: 6 + REMARKS.days });
		game.progress.neighborhood.deed = deed();
		expect(talkTo(game, "neighbor-1")?.town?.kind).not.toBe("remark");
		game.progress.neighborhood.deed = deed({ day: 6 + REMARKS.days });
		expect(talkTo(game, "adventurer-2")?.town).toBeUndefined();
	});
});
