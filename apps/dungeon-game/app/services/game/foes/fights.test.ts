/**
 * Whole fights by a scripted player who sees only what the page shows and makes mistakes: every species
 * and every boss can be beaten by a character of the level of its floor, wherever the seed puts it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { FoeSpecies } from "../types";

import { createFight } from "../../../test/foes";
import { ScriptedPlayer } from "../../../test/scripted-player";
import { SPECIES as NAMES } from "../types";

import { BOSS_OF, isBoss } from "./bosses";
import { bossPartyOf } from "./parties";

/** The fights each share comes from, and the longest one of them may take. */
const FIGHTS = { count: 8, seconds: 120 } as const;

/** The first floor of the first and the last stratum, and one of the Abyss. */
const FLOORS = [1, 61, 80];

/** The first and the last floor a boss guards before the Abyss. */
const BOSS_FLOORS = [14, 74];

/** The share of fights won, and the seconds and wounds of an average one. */
function play(fighters: ReadonlyArray<Fighter>, floor: number, god: string | null = null) {
	let players = Array.from({ length: FIGHTS.count }, (_, index) => {
		let player = new ScriptedPlayer(
			createFight(fighters, { floor, god, seed: index + 1 }),
			index + 1,
		);
		return { won: player.fight(FIGHTS.seconds), player };
	});
	let sum = (value: (one: (typeof players)[number]) => number) =>
		players.reduce((total, one) => total + value(one), 0) / FIGHTS.count;
	return {
		won: sum(({ won }) => (won ? 1 : 0)),
		seconds: sum(({ player }) => player.time),
		wounds: sum(({ player }) => player.events["wounded"] ?? 0),
	};
}

describe.each(FLOORS)("on floor %i", (floor) => {
	test.each(NAMES.filter((species) => !isBoss(species)))("two of %s are beaten", (species) => {
		let { seconds, won } = play([species, species], floor);

		expect(won).toBeGreaterThanOrEqual(0.85);
		expect(seconds).toBeLessThan(30);
	});
});

describe.each(BOSS_FLOORS)("before the city of floor %i", (floor) => {
	test.each(Object.values(BOSS_OF))("%s alone is beaten most of the time", (species) => {
		let { seconds, won } = play([species], floor);

		expect(won).toBeGreaterThanOrEqual(0.75);
		expect(seconds).toBeGreaterThan(6);
	});

	test.each(Object.entries(BOSS_OF))("the boss of %s can be beaten with its minions", (stratum) => {
		let party: FoeSpecies[] = bossPartyOf(stratum as keyof typeof BOSS_OF);

		expect(play(party, floor).won).toBeGreaterThanOrEqual(0.5);
	});
});

test.each([null, "tyr", "neith", "kagutsuchi"])(
	"the one who went before can be beaten, and is the hardest, with %s as the god",
	(god) => {
		let last = play(["forerunner"], 75, god);

		expect(last.won).toBeGreaterThanOrEqual(0.5);
		expect(last.wounds).toBeGreaterThan(play(["arachne"], 74).wounds);
	},
);
