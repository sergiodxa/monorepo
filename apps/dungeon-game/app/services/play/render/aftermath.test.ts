/**
 * Checks what a frame remembers of the ones before: that a foe that falls leaves its body, that a mark
 * leaves its blow only once it lands, and that magic is shown the frame after it is told.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Mark } from "~/app/services/game/foes/mind";
import type { FoeSpecies } from "~/app/services/game/types";

import { ALLIES, ALLY_KINDS } from "~/app/services/game/allies/kinds/index";
import { createFoe } from "~/app/services/game/floor";
import { mindOf } from "~/app/services/game/foes/mind";
import { statsOf } from "~/app/services/game/foes/state";
import { SPECIES } from "~/app/services/game/types";
import { startGame } from "~/app/test/game";
import { BLOW_RADIUS } from "~/resources/art/spells/blows/blow-radius";

import { aftermathOf, BODY, LINE_TIME, noteAllies, noteSpells } from "./aftermath";

/** A game with one foe in the room, already seen once. */
function facing(species: FoeSpecies) {
	let game = startGame(1);
	let foe = createFoe(1, species, { x: 100, y: 100 });
	game.room.foes = [foe];
	aftermathOf({ game, time: 0 });
	return { foe, game };
}

/** A mark that lands after half a second. */
function mark(time: number): Mark {
	return {
		kind: "slam",
		x: 80,
		y: 90,
		radius: 30,
		time,
		lands: 0.5,
		lasts: 0,
		power: 1,
		effects: null,
		tied: true,
		follows: false,
	};
}

test("a foe that falls leaves its body for a moment", () => {
	let { foe, game } = facing("wolf");
	foe.life = 0;
	game.room.foes = [];

	expect(aftermathOf({ game, time: 1 }).bodies).toEqual([{ foe, since: 1 }]);
	expect(aftermathOf({ game, time: 1 + BODY.stays }).bodies).toEqual([]);
});

test("a foe that gets away alive leaves no body", () => {
	let { game } = facing("wolf");
	game.room.foes = [];

	expect(aftermathOf({ game, time: 1 }).bodies).toEqual([]);
});

test("leaving the room leaves nobody on the floor", () => {
	let { game } = facing("wolf");
	game.rooms = [{ ...game.room, foes: [] }];

	expect(aftermathOf({ game, time: 1 }).bodies).toEqual([]);
});

test("a mark leaves its blow when it lands, once, as wide as it is", () => {
	let { foe, game } = facing("minotaur");
	let slam = mark(0.3);
	mindOf(foe).marks = [slam];
	expect(aftermathOf({ game, time: 1 }).bursts).toEqual([]);

	slam.time = 0.51;
	mindOf(foe).marks = [];

	let burst = { name: "blow/slam", x: 80, y: 90, since: 1.1, size: 1.5 };
	expect(aftermathOf({ game, time: 1.1 }).bursts).toEqual([burst]);
	expect(aftermathOf({ game, time: 1.2 }).bursts).toEqual([burst]);
	expect(aftermathOf({ game, time: 3 }).bursts).toEqual([]);
});

test("whatever a foe lands on the floor has a drawing for that moment", () => {
	let kinds = SPECIES.flatMap((species) => {
		let { moves, phases = [] } = statsOf(species);
		let all = [...moves, ...phases.flatMap((phase) => phase.moves)];
		return all.flatMap((move) => ("mark" in move && move.mark !== undefined ? [move.mark] : []));
	});
	expect(kinds).toEqual(expect.arrayContaining(["beam", "snare", "slam"]));
	for (let kind of new Set(kinds)) {
		let { foe, game } = facing("wolf");
		let landing = { ...mark(0.3), kind };
		mindOf(foe).marks = [landing];
		aftermathOf({ game, time: 0.3 });
		landing.time = landing.lands;
		expect(aftermathOf({ game, time: 0.5 }).bursts).toMatchObject([{ name: `blow/${kind}` }]);
	}
});

test("a mark that is called off leaves nothing", () => {
	let { foe, game } = facing("minotaur");
	mindOf(foe).marks = [mark(0.3)];
	aftermathOf({ game, time: 1 });
	mindOf(foe).marks = [];

	expect(aftermathOf({ game, time: 1.1 }).bursts).toEqual([]);
});

test("magic shows its bursts, and its lines of lightning for an instant", () => {
	let { game } = facing("wolf");
	noteSpells(game, [
		{ kind: "impact", spell: "fireball", x: 10, y: 20 },
		{ kind: "explosion", spell: "ice-prison", radius: 40, x: 10, y: 20 },
		{ kind: "bolt", spell: "chain-lightning", x: 10, y: 20, to: { x: 60, y: 20 } },
		{ kind: "cooling", spell: "spark", x: 0, y: 0 },
	]);

	let { bursts, lines } = aftermathOf({ game, time: 2 });
	expect(bursts.map(({ name }) => name)).toEqual([
		"fireball/impact",
		"ice-prison/explosion",
		"chain-lightning/impact",
	]);
	expect(lines).toEqual([{ from: { x: 10, y: 20 }, to: { x: 60, y: 20 }, since: 2 }]);
	expect(aftermathOf({ game, time: 2.01 + LINE_TIME }).lines).toEqual([]);
});

test("a bolt of a storm comes down where it bursts, for an instant", () => {
	let { game } = facing("wolf");
	noteSpells(game, [{ kind: "explosion", spell: "storm", radius: 14, x: 10, y: 20 }]);
	let names = (time: number) => aftermathOf({ game, time }).bursts.map(({ name }) => name);

	expect(names(2)).toEqual(["storm/flight", "storm/impact"]);
	expect(names(2.21)).toEqual([]);
});

test("something thrown bursts over the whole place it marked", () => {
	let { game } = facing("wolf");
	noteAllies(game, [
		{ kind: "burst", x: 50, y: 60, radius: BLOW_RADIUS * 2 },
		{ kind: "slam", x: 1, y: 1 },
	]);
	expect(aftermathOf({ game, time: 1 }).bursts).toMatchObject([
		{ name: "blow/burst", x: 50, y: 60, size: 2 },
	]);
});

test.each(ALLY_KINDS)("the %s is seen rising and falling apart where it happens", (ally) => {
	let { game } = facing("wolf");
	noteAllies(game, [
		{ kind: "ally-rose", ally, x: 50, y: 60 },
		{ kind: "ally-fell", ally, x: 90, y: 70 },
	]);
	let { spell } = ALLIES[ally];
	expect(aftermathOf({ game, time: 1 }).bursts).toMatchObject([
		{ name: `${spell}/rise`, x: 50, y: 60 },
		{ name: `${spell}/falls`, x: 90, y: 70 },
	]);
});
