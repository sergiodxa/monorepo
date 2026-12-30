/**
 * The longer warning, measured on attacks of every family of foes: each one takes the same half a second more, settled
 * where it goes, and none changes while the aid is off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Foe, FoeSpecies } from "../types";

import { arena, CENTER } from "../../../test/arena";
import { AIDS, FIXED_STEP } from "../balance";
import { NO_CONTROLS } from "../engine";
import { isHead } from "../tiamat/kinds";

import type { Move } from "./moves";

import { createFoe } from "./create";
import { holdLeft } from "./patience";
import { begin } from "./perform";
import { SPECIES } from "./species";
import { moveOf } from "./state";

/** Those whose signal is something else: a fuse that burns by itself, and a hop that runs away. */
const OTHERS: ReadonlyArray<FoeSpecies> = ["live-bomb", "golden-slime"];

/** Every attack there is, by who does it. */
const EVERY = Object.entries(SPECIES).flatMap(([species, { moves }]) =>
	isHead(species as FoeSpecies) || OTHERS.includes(species as FoeSpecies)
		? []
		: moves.map(({ id }) => [species as FoeSpecies, id] as const),
);

/** One attack in each few of them, which keeps every kind of move and every family while it stays quick to play. */
const ATTACKS = EVERY.filter((_, index) => index % 9 === 0);

/** Leaves one foe beside the character, in a room with nothing else going on. */
function meet(game: Game, species: FoeSpecies): Foe {
	let foe = createFoe(1, species, { x: CENTER.x + 40, y: CENTER.y });
	Object.assign(game.room, { foes: [foe], leavings: [], bursts: [], throws: [] });
	game.arrows = [];
	return foe;
}

/** Plays an attack until its signal is over, with the mark of a dive as part of it, and answers how long it took. */
function warningOf(game: Game, species: FoeSpecies, id: string, warnings: boolean): number | null {
	let foe = meet(game, species);
	game.aids = { warnings, fires: false };
	let move: Move = moveOf(game, foe, id);
	begin(game, foe, move);
	let isWarning = () =>
		(foe.action.kind === "windup" || (move.kind === "dive" && foe.action.kind === "act")) &&
		foe.action.move === move.id;
	for (let steps = 0; steps < 900; steps++) {
		if (!isWarning()) return steps * FIXED_STEP;
		Object.assign(game.hero, CENTER);
		game.hero.wounds = 0;
		game.step(NO_CONTROLS);
	}
	return null;
}

describe("the longer warning", () => {
	test("gives every attack the same time more, and only when it is on", () => {
		let game = arena({});
		let wrong = ATTACKS.flatMap(([species, id]) => {
			let plain = warningOf(game, species, id, false);
			let long = warningOf(game, species, id, true);
			if (plain === null || long === null) return [`${species}/${id}: ${plain} ${long}`];
			let more = long - plain;
			return Math.abs(more - AIDS.warning) > FIXED_STEP * 2 ? [`${species}/${id}: ${more}`] : [];
		});
		expect(wrong).toEqual([]);
	});

	test("keeps the marks on the floor waiting with the attack, so both land together", () => {
		let [species, id] = EVERY.find(
			([species, id]) => SPECIES[species].moves.find((move) => move.id === id)?.kind === "slam",
		)!;
		let landing = (warnings: boolean): number => {
			let game = arena({});
			let foe = meet(game, species);
			game.aids = { warnings, fires: false };
			begin(game, foe, moveOf(game, foe, id));
			for (let steps = 0; steps < 600; steps++) {
				if (game.takeEvents().some(({ kind }) => kind === "slam")) return steps * FIXED_STEP;
				game.step(NO_CONTROLS);
			}
			return Infinity;
		};

		expect(landing(true) - landing(false)).toBeCloseTo(AIDS.warning, 1);
	});

	test("tells those who watch the attack how much longer it will take", () => {
		let game = arena({});
		let foe = meet(game, "guard");
		begin(game, foe, moveOf(game, foe, SPECIES.guard.moves[0]!.id));

		expect(holdLeft(game, foe)).toBe(0);
		game.aids = { warnings: true, fires: false };
		expect(holdLeft(game, foe)).toBe(AIDS.warning);
	});
});
