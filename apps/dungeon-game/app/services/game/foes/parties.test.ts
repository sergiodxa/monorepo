/**
 * Who waits on each floor: every stratum introduces its species a few at a time, whichever place the
 * seed gives it, and the Abyss mixes two of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { FoeSpecies } from "../types";
import type { Stratum } from "../world/types";

import { DRAGON_COLORS } from "../styles/dragons/colors";
import { isRoaming } from "../styles/monsters";
import { SPECIES as NAMES } from "../types";
import { createFloor } from "../world/dungeon";
import { newWorld } from "../world/memory";
import { stratumAt, stratumOf } from "../world/strata";
import { LAIR_STYLE, STRATA } from "../world/types";

import { isBoss } from "./bosses";
import { isHomeless } from "./guardian";
import { bossPartyOf, CAST, habitatOf, speciesOn } from "./parties";
import { SPECIES } from "./species";

/** One of the five strata, at one of the places the seed can give it. */
function stratum(id: (typeof STRATA)[number], index: number): Stratum {
	return stratumAt(id, index, index * 15 + 1);
}

describe.each(STRATA)("%s", (id) => {
	test.each([0, 2, 4])(
		"as stratum %i, holds only its own species, and some on every floor",
		(index) => {
			let place = stratum(id, index);
			for (let floor = place.from; floor <= place.to; floor++) {
				let parties = CAST.partiesOf(stratumAt(id, index, floor), floor);
				expect(parties.length).toBeGreaterThan(0);
				expect(parties.some(({ species }) => species.length <= 2)).toBe(true);
				for (let party of parties) {
					expect(party.from).toBeLessThanOrEqual(floor);
					expect(party.species.length).toBeLessThanOrEqual(4);
					for (let species of party.species)
						if (!isRoaming(species)) expect(SPECIES[species].stratum).toBe(id);
				}
			}
		},
	);

	test("every one of its species waits somewhere in it", () => {
		let place = stratum(id, 1);
		let met = new Set(
			Array.from({ length: 14 }, (_, index) =>
				speciesOn(stratumAt(id, 1, place.from + index), place.from + index),
			).flat(),
		);
		for (let one of met) if (isRoaming(one)) met.delete(one);
		let own = NAMES.filter(
			(one) => SPECIES[one].stratum === id && !isBoss(one) && !isHomeless(one),
		);

		expect([...met].sort()).toEqual([...own].sort());
	});

	test("its boss comes first, with two minions", () => {
		let [boss, ...minions] = bossPartyOf(id);

		expect(SPECIES[boss!]).toMatchObject({ role: "boss", stratum: id });
		expect(minions).toHaveLength(2);
		expect(minions.some(isBoss)).toBe(false);
	});
});

test("the Abyss has groups of both of its strata, and some of the two together", () => {
	let abyss: Stratum = {
		index: 5,
		fallen: [],
		id: "abyss",
		rules: ["forge", "ruins"],
		style: "forge",
		from: 76,
		to: 90,
	};
	let settled = CAST.partiesOf(abyss, 80).filter(({ species }) => !species.some(isRoaming));
	let strata = settled.map(({ species }) =>
		[...new Set(species.map((one) => SPECIES[one].stratum))].sort().join("+"),
	);

	expect(new Set(strata)).toEqual(new Set(["forge", "ruins", "forge+ruins"]));
});

test("those that hide wait where something covers them", () => {
	expect(habitatOf("spider")).toBe('"');
	expect(habitatOf("eel")).toBe("~");
	expect(habitatOf("golem")).toBe(".");
});

/** The whelps, which have a stratum of their own and also live in the lair of the dragons, whatever its rules are. */
const WHELPS_KNOWN = new Set<string>(DRAGON_COLORS.map((color) => `${color}-whelp`));

test("the generator fills whole floors with them, whatever the seed", () => {
	for (let floor of [1, 9, 14, 38, 74, 81]) {
		for (let seed of [1, 2, 3, 4]) {
			let world = newWorld({ seed, run: "a" });
			let rooms = createFloor(seed, { cast: CAST, day: 1, floor, world });
			let foes = rooms.flatMap((room) => room.foes);
			let { rules, style } = stratumOf(seed, floor, world);
			let isVisiting = (species: FoeSpecies) =>
				isRoaming(species) || (style === LAIR_STYLE && WHELPS_KNOWN.has(species));
			let settled = foes.filter(({ species }) => !isVisiting(species));
			let strata = new Set(settled.map(({ species }) => SPECIES[species].stratum));

			expect(foes.length).toBeGreaterThan(0);
			for (let id of strata) expect(rules).toContain(id);
		}
	}
});
