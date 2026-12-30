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
import type { StratumId } from "../world/types";

import { createFight } from "../../../test/foes";
import { ScriptedPlayer } from "../../../test/scripted-player";
import { GODS, SPECIES as NAMES } from "../types";
import { tilesOfDen } from "../world/dens";
import { STRATA } from "../world/types";

import { BOSS_OF, isBoss } from "./bosses";
import { isHomeless, isLone, makeOf } from "./guardian";
import { partyOf } from "./guards";
import { NAMED_DRAGONS } from "./named-dragons";
import { bossPartyOf } from "./parties";
import { SPECIES as STATS } from "./species";
import { WANDERERS } from "./wanderers";

/**
 * The fights each share comes from, more for a boss alone, whose share is closer to its limit, and the
 * longest one of them may take.
 */
const FIGHTS = { count: 8, boss: 24, seconds: 120 } as const;

/** The milliseconds the fights against a boss may take on a busy machine. */
const PATIENCE = 300_000;

/** The first floor of the first and the last stratum, and one of the Abyss. */
const FLOORS = [1, 61, 80];

/** The floors of the Abyss a dragon with a name can guard first. */
const DEEP_FLOORS = [104, 134];

/** The first and the last floor a boss guards before the Abyss. */
const BOSS_FLOORS = [14, 74];

/** The share of fights won, and the seconds and wounds of an average one. */
function play(
	fighters: ReadonlyArray<Fighter>,
	floor: number,
	{
		count = FIGHTS.count,
		god = null,
		stratum,
		tiles,
	}: {
		count?: number;
		god?: string | null;
		stratum?: StratumId;
		tiles?: ReadonlyArray<string>;
	} = {},
) {
	let players = Array.from({ length: count }, (_, index) => {
		let game = createFight(fighters, {
			floor,
			god,
			seed: index + 1,
			...(tiles === undefined ? {} : { tiles }),
		});
		if (stratum !== undefined) makeOf(game.room.foes[0]!, stratum);
		let player = new ScriptedPlayer(game, index + 1);
		return { won: player.fight(FIGHTS.seconds), player };
	});
	let sum = (value: (one: (typeof players)[number]) => number) =>
		players.reduce((total, one) => total + value(one), 0) / count;
	return {
		won: sum(({ won }) => (won ? 1 : 0)),
		seconds: sum(({ player }) => player.time),
		wounds: sum(({ player }) => player.events["wounded"] ?? 0),
	};
}

/** Whether a species is met in pairs or more. */
function isCommon(species: FoeSpecies): boolean {
	return !isBoss(species) && !isLone(species) && STATS[species].stands !== true;
}

describe.each(FLOORS)("on floor %i", (floor) => {
	test.each(NAMES.filter((species) => STATS[species].stands === true))(
		"one %s is beaten, since two are never together",
		(species) => {
			let { seconds, won } = play([species], floor);

			expect(won).toBeGreaterThanOrEqual(0.85);
			expect(seconds).toBeLessThan(40);
		},
	);

	test.each(NAMES.filter(isCommon))("two of %s are beaten", (species) => {
		let { seconds, won } = play([species, species], floor);

		expect(won).toBeGreaterThanOrEqual(0.85);
		expect(seconds).toBeLessThan(30);
	});
});

describe.each(BOSS_FLOORS)("before the city of floor %i", (floor) => {
	test.each(Object.values(BOSS_OF))(
		"%s alone is beaten most of the time",
		(species) => {
			let { seconds, won } = play([species], floor, { count: FIGHTS.boss });

			expect(won).toBeGreaterThanOrEqual(0.75);
			expect(seconds).toBeGreaterThan(6);
		},
		PATIENCE,
	);

	test.each(Object.entries(BOSS_OF))("the boss of %s can be beaten with its minions", (stratum) => {
		let party: FoeSpecies[] = bossPartyOf(stratum as keyof typeof BOSS_OF);

		expect(play(party, floor).won).toBeGreaterThanOrEqual(0.5);
	});
});

describe.each(DEEP_FLOORS)("at the end of floor %i", (floor) => {
	test.each(NAMED_DRAGONS)(
		"%s is beaten most of the time, alone and with its whelps",
		(species) => {
			let tiles = tilesOfDen(species, { down: 0 });
			let { seconds, won } = play([species], floor, { count: FIGHTS.boss, tiles });

			expect(won).toBeGreaterThanOrEqual(0.75);
			expect(seconds).toBeGreaterThan(8);
			expect(play(partyOf(species), floor, { tiles }).won).toBeGreaterThanOrEqual(0.5);
		},
		PATIENCE,
	);
});

describe("the guardian of a cleared floor", () => {
	test.each(STRATA.map((stratum, index) => ({ stratum, floor: index * 15 + 13 })))(
		"of the $stratum takes longer than a strong foe, and can be beaten",
		({ floor, stratum }) => {
			let guardian = play(["guardian"], floor, { count: FIGHTS.boss, stratum });
			let boss = play([BOSS_OF[stratum]], floor, { count: FIGHTS.boss });
			let [common] = NAMES.filter(
				(species) => STATS[species].stratum === stratum && !isBoss(species) && !isHomeless(species),
			);
			let champion = play([{ species: common!, strong: true }], floor);

			expect(guardian.won).toBeGreaterThanOrEqual(0.9);
			expect(guardian.seconds).toBeGreaterThan(champion.seconds * 1.4);
			expect(guardian.seconds).toBeLessThan(boss.seconds * 1.4);
			expect(guardian.wounds).toBeLessThan(boss.wounds + 0.5);
		},
		PATIENCE,
	);
});

describe.each([1, 13, 31, 61, 80])("on its day on floor %i", (floor) => {
	test.each(WANDERERS)("%s takes a while to beat, and can be beaten", (species) => {
		let { seconds, won, wounds } = play([species], floor);

		expect(won).toBeGreaterThanOrEqual(0.75);
		if (floor >= 61 && species !== "quarry-ram") expect(wounds).toBeGreaterThan(0);
		expect(seconds).toBeGreaterThan(5);
		expect(seconds).toBeLessThan(60);
	});
});

test.each([null, ...GODS])(
	"the one who went before can be beaten, and is the hardest, with %s as the god",
	(god) => {
		let last = play(["forerunner"], 75, { god });

		expect(last.won).toBeGreaterThanOrEqual(0.5);
		expect(last.wounds).toBeGreaterThan(play(["arachne"], 74).wounds);
	},
);
