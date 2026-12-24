/**
 * The missions of the gods: when each one is offered, that its floor always has room for it, and how it
 * begins, is won and is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { GodId, Room } from "../types";

import { createFloor, isSolid, speciesAt } from "../floor";
import { noAttributes } from "../progress";
import { GODS } from "../types";

import type { GrowthNews, GrowthProgress, Happening, Trip } from "./types";

import { FEATS, ORDEAL, PREY } from "./balance";
import { newGrowth } from "./layers";
import { missionFloor, missionStatus, planMission, takeMission } from "./missions";
import { newTrip, witness } from "./witness";

/** A character with a D, ready for a god's mission. */
const TRAINED = { ...noAttributes(), agility: 500 };

/** The growth of someone who has done the feat of a god. */
function ready(god: GodId): GrowthProgress {
	let growth = newGrowth();
	growth.record.feats[god] = FEATS[god];
	return growth;
}

/** The growth of someone who accepted a mission, which waits on floor 6. */
function accepted(god: GodId): GrowthProgress {
	let taken = takeMission(ready(god), { attributes: TRAINED, deepest: 6, god });
	if (isFailure(taken)) throw taken.error;
	return taken.data;
}

/** Tells several things in a row, on the mission's floor unless they say otherwise. */
function tell(god: GodId, growth: GrowthProgress, ...happenings: Happening[]) {
	let trip: Trip = { ...newTrip(), floor: 6 };
	let now = growth;
	let news: GrowthNews[] = [];
	for (let happening of happenings) {
		let after = witness({ god, growth: now, trip }, happening);
		({ growth: now, trip } = after);
		news.push(...after.news);
	}
	return { growth: now, trip, news };
}

/** A foe of the mission falls, or any other one. */
function felled(isMission = true, by: "melee" | "fire" = "melee"): Happening {
	return {
		kind: "felled",
		with: by,
		isStrong: false,
		isBoss: false,
		isUnseen: false,
		isMission,
		wounds: 0,
	};
}

/** The mission's foes wake up. */
const FIGHT: Happening = { kind: "fight", isMission: true };

describe("the offer", () => {
	test.each(GODS)("%s asks for a D and a feat", (god) => {
		let growth = ready(god);
		expect(missionStatus(growth, TRAINED, god).state).toBe("offered");
		expect(missionStatus(growth, { ...TRAINED, agility: 499 }, god)).toMatchObject({
			state: "locked",
			hasScore: false,
		});
		growth.record.feats[god]--;
		expect(missionStatus(growth, TRAINED, god)).toEqual({
			state: "locked",
			hasScore: true,
			feats: FEATS[god] - 1,
			needed: FEATS[god],
		});
	});

	test("needs a god, and is accepted once", () => {
		let who = { attributes: TRAINED, deepest: 6 };
		expect(takeMission(newGrowth(), { ...who, god: null })).toMatchObject({
			error: { reason: "godless" },
		});
		expect(takeMission(newGrowth(), { ...who, god: "tyr" })).toMatchObject({
			error: { reason: "locked" },
		});
		expect(takeMission(accepted("tyr"), { ...who, god: "tyr" })).toMatchObject({
			error: { reason: "taken" },
		});
		expect(isSuccess(takeMission(ready("tyr"), { ...who, god: "tyr" }))).toBe(true);
	});

	test("its floor is one the character can reach, inside their stratum", () => {
		expect([0, 6, 10, 13, 20].map((deepest) => missionFloor(1, deepest))).toEqual([
			3, 6, 9, 13, 13,
		]);
		expect([15, 20, 30].map((deepest) => missionFloor(2, deepest))).toEqual([18, 19, 28]);
	});
});

describe("the plan", () => {
	/** The plan of a god's mission on a floor of a seed. */
	function planOf(god: GodId, floor: number, seed: number) {
		let rooms: Room[] = createFloor(seed, { floor });
		let plan = planMission(
			{ state: "taken", tries: 0, god, floor },
			{ rooms, seed, species: speciesAt(floor) },
		);
		return { rooms, plan: plan! };
	}

	test.each(GODS)("%s has a place for every foe on every floor", (god) => {
		for (let seed = 1; seed <= 25; seed++) {
			for (let floor = 3; floor <= 13; floor++) {
				let { plan, rooms } = planOf(god, floor, seed);
				expect(plan.stages.length).toBeGreaterThan(0);
				for (let { foes, room } of plan.stages) {
					expect(room).not.toBe(0);
					expect(foes).toHaveLength(god === "kagutsuchi" ? ORDEAL.foes : 1);
					expect(new Set(foes.map(({ x, y }) => `${x},${y}`)).size).toBe(foes.length);
					for (let foe of foes) expect(isSolid(rooms[room]!, foe.x, foe.y)).toBe(false);
				}
			}
		}
	});

	test("the tracks lead through the doors to each hiding place", () => {
		for (let seed = 1; seed <= 25; seed++) {
			let { plan, rooms } = planOf("neith", 6, seed);
			expect(plan.stages).toHaveLength(PREY.dens);
			let at = 0;
			for (let { room, tracks } of plan.stages) {
				expect(tracks.length).toBeGreaterThan(0);
				for (let track of tracks) {
					expect(track.room).toBe(at);
					at = rooms[at]!.doors[track.leads]!;
				}
				expect(at).toBe(room);
			}
		}
	});

	test("is the same each time it is asked, and another after a defeat", () => {
		expect(planOf("neith", 6, 3).plan).toEqual(planOf("neith", 6, 3).plan);
		let rooms = createFloor(3, { floor: 9 });
		let plans = [0, 1, 2, 3, 4].map((tries) => {
			let mission = { state: "taken", tries, god: "neith", floor: 9 } as const;
			return JSON.stringify(planMission(mission, { rooms, seed: 3, species: ["bat"] }));
		});
		expect(new Set(plans).size).toBeGreaterThan(1);
	});

	test("there is none until the mission is accepted", () => {
		let context = { rooms: createFloor(3), seed: 3, species: speciesAt(1) };
		expect(planMission({ state: "open", tries: 0 }, context)).toBeNull();
	});
});

describe("the duel of Týr", () => {
	test("is won when the champion falls", () => {
		let { growth, news } = tell("tyr", accepted("tyr"), FIGHT, felled(false), felled());
		expect(news).toEqual([
			{ kind: "mission-began", god: "tyr" },
			{ kind: "mission-won", god: "tyr" },
		]);
		expect(growth.mission).toEqual({ state: "won", tries: 0, god: "tyr" });
	});

	test.each([
		[{ kind: "fled", isMission: true }, "fled"],
		[{ kind: "fallen" }, "fallen"],
		[{ kind: "left" }, "left"],
	] as const)("is lost by %o, and offered again", (happening, reason) => {
		let { growth, news } = tell("tyr", accepted("tyr"), FIGHT, happening);
		expect(news.at(-1)).toEqual({ kind: "mission-lost", god: "tyr", reason });
		expect(growth.mission).toEqual({ state: "open", tries: 1 });
		expect(missionStatus(growth, TRAINED, "tyr").state).toBe("offered");
	});

	test("waits through any trip that never reaches the champion", () => {
		let growth = accepted("tyr");
		let after = tell("tyr", growth, { kind: "fight", isMission: false }, { kind: "fallen" });
		expect(after.growth.mission).toEqual(growth.mission);
	});
});

describe("the hunt of Neith", () => {
	test("begins with the tracks and survives the prey getting away twice", () => {
		let { growth, news } = tell(
			"neith",
			accepted("neith"),
			{ kind: "tracked" },
			FIGHT,
			{ kind: "escaped" },
			FIGHT,
			{ kind: "fled", isMission: true },
			FIGHT,
			felled(),
		);
		expect(news.map(({ kind }) => kind)).toEqual([
			"mission-began",
			"prey-moved",
			"prey-moved",
			"mission-won",
		]);
		expect(news[1]).toEqual({ kind: "prey-moved", left: 1 });
		expect(growth.mission.state).toBe("won");
	});

	test("is lost with its last hiding place, or by leaving the floor", () => {
		let escaped: Happening = { kind: "escaped" };
		let out = tell("neith", accepted("neith"), FIGHT, escaped, escaped, escaped);
		expect(out.news.at(-1)).toMatchObject({ kind: "mission-lost", reason: "escaped" });
		let gone = tell("neith", accepted("neith"), { kind: "tracked" }, { kind: "arrived", floor: 7 });
		expect(gone.news.at(-1)).toMatchObject({ kind: "mission-lost", reason: "left" });
	});
});

describe("the ordeal of Kagutsuchi", () => {
	/** A hit on one of the ordeal's foes. */
	function struck(by: "melee" | "fire" | "returned", isMission = true): Happening {
		return { kind: "struck", with: by, near: 2, isMission };
	}

	test("is won when every foe burns", () => {
		let fallen = Array.from({ length: ORDEAL.foes }, () => felled(true, "fire"));
		let { growth } = tell("kagutsuchi", accepted("kagutsuchi"), FIGHT, struck("fire"), ...fallen);
		expect(growth.mission.state).toBe("won");
	});

	test("is lost by the first hit of a weapon, and never by a foe's own attack returned", () => {
		let lost = tell("kagutsuchi", accepted("kagutsuchi"), struck("melee"));
		expect(lost.news.at(-1)).toMatchObject({ kind: "mission-lost", reason: "weapon" });
		let going = tell("kagutsuchi", accepted("kagutsuchi"), FIGHT, struck("returned"));
		expect(going.growth.mission.state).toBe("taken");
		let elsewhere = tell("kagutsuchi", accepted("kagutsuchi"), FIGHT, struck("melee", false));
		expect(elsewhere.growth.mission.state).toBe("taken");
	});
});
