/**
 * The missions of the gods: when each one is offered, that its floor always has room for it, and how it
 * begins, is won and is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { SpellId } from "../magic/spells";
import type { FoeSpecies, GodId, Room, Side } from "../types";

import { landingBy, planHeist, vaultOf } from "../../../test/heist";
import { createFloor, isSolid, speciesAt } from "../floor";
import { CAST, speciesOn } from "../foes/parties";
import { SPECIES } from "../foes/species";
import { noAttributes } from "../progress";
import { monsterOf } from "../styles/monsters";
import { GODS } from "../types";
import { newWorld } from "../world/memory";
import { isCity, isThreshold, stratumOf } from "../world/strata";

import type { GrowthNews, GrowthProgress, Happening, Trip } from "./types";

import {
	BOUT,
	BREEZE,
	CLUSTER,
	CROSSROADS,
	ESCAPADE,
	FIELD,
	FLOOD,
	ORDEAL,
	PACK,
	PREY,
	PROXY,
	REAPING,
	SCRIPT,
	SIEGE,
	THEFT,
	VIGIL,
} from "./balance";
import { amountOf, featsOf } from "./feats";
import { newGrowth } from "./layers";
import { missionFloor, missionStatus, planMission, takeMission } from "./missions";
import { newTrip, witness } from "./witness";

/** A character with a D, ready for a god's mission. */
const TRAINED = { ...noAttributes(), agility: 500 };

/** The growth of someone who has done the feat of a god. */
function ready(god: GodId): GrowthProgress {
	let growth = newGrowth();
	growth.record.feats[god] = amountOf(god, featsOf(god)[0]!);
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
			feat: featsOf(god)[0],
			feats: amountOf(god, featsOf(god)[0]!) - 1,
			needed: amountOf(god, featsOf(god)[0]!),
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

/** How many foes wait in each place of a mission, one place after another. */
const FOES: Readonly<Record<GodId, ReadonlyArray<number>>> = {
	tyr: [1],
	neith: Array.from({ length: PREY.dens }, () => 1),
	kagutsuchi: [ORDEAL.foes],
	athena: SIEGE.waves,
	thor: [1],
	hermes: [THEFT.guards],
	pollux: [BOUT.foes],
	skadi: [],
	illapa: [CLUSTER.foes],
	hecate: [CROSSROADS.foes],
	shu: [BREEZE.foes],
	pachamama: [0, ...FIELD.waves],
	amaterasu: [VIGIL.foes],
	morrigan: [1],
	hades: [PROXY.foes],
	ogun: [REAPING.foes],
	cernunnos: [PACK.foes],
	odin: [SCRIPT.foes],
	loki: [],
	hephaestus: [1],
	poseidon: [FLOOD.foes],
};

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

	test("casts a champion that waits in plain sight before one that hides", () => {
		let rooms: Room[] = createFloor(1, { floor: 5 });
		let castFrom = (species: ReadonlyArray<FoeSpecies>) =>
			planMission({ state: "taken", tries: 0, god: "tyr", floor: 5 }, { rooms, seed: 1, species })!
				.stages.flatMap(({ foes }) => foes)
				.map((foe) => foe.species);
		expect(SPECIES.spider.hides).toBe(true);
		expect(castFrom(["spider", "bat"])).not.toContain("spider");
		expect(castFrom(["spider"])).toContain("spider");
	});

	test("puts nobody and nothing in deep water or lava, whoever the god is", () => {
		let sunk: string[] = [];
		for (let seed = 1; seed <= 4; seed++) {
			let world = newWorld({ seed, run: `run-${seed}` });
			for (let floor = 3; floor <= 88; floor++) {
				if (isCity(floor) || isThreshold(floor)) continue;
				let rooms: Room[] = createFloor(seed, { cast: CAST, floor, world });
				let species = speciesOn(stratumOf(seed, floor, world), floor);
				for (let god of GODS) {
					let mission = { state: "taken", tries: 0, god, floor } as const;
					let { stages } = planMission(mission, { rooms, seed, species })!;
					for (let { foes, prize, room } of stages) {
						let spots = prize === undefined ? foes : [...foes, prize];
						let isSunk = spots.some(({ x, y }) => isSolid(rooms[room]!, x, y));
						if (isSunk) sunk.push(`${god} on floor ${floor} of seed ${seed}`);
					}
				}
			}
		}
		expect(sunk).toEqual([]);
	}, 120_000);

	test.each(GODS)("%s has a place for every foe on every floor", (god) => {
		for (let seed = 1; seed <= 25; seed++) {
			for (let floor = 3; floor <= 13; floor++) {
				let { plan, rooms } = planOf(god, floor, seed);
				expect(plan.stages).toHaveLength(FOES[god].length);
				for (let [index, { foes, room }] of plan.stages.entries()) {
					expect(room).not.toBe(0);
					expect(foes).toHaveLength(FOES[god][index]!);
					expect(new Set(foes.map(({ x, y }) => `${x},${y}`)).size).toBe(foes.length);
					for (let foe of foes) expect(isSolid(rooms[room]!, foe.x, foe.y)).toBe(false);
				}
			}
		}
	});

	test("a thief can reach the prize of Hermes unseen from any door", () => {
		for (let seed = 1; seed <= 25; seed++) {
			for (let floor of [3, 6, 9, 12]) {
				let { plan, rooms } = planOf("hermes", floor, seed);
				let stage = plan.stages[0]!;
				let room = rooms[stage.room]!;
				for (let side of Object.keys(room.doors) as Side[]) {
					let way = planHeist(room, landingBy(room, side), vaultOf(stage));
					expect(way, `seed ${seed}, floor ${floor}, ${side}`).not.toBeNull();
				}
			}
		}
	});

	test("the prize of Hermes is out of the reach of its guards, who carry no shield", () => {
		for (let seed = 1; seed <= 25; seed++) {
			for (let floor = 3; floor <= 13; floor++) {
				let { plan, rooms } = planOf("hermes", floor, seed);
				let { foes, prize, room } = plan.stages[0]!;
				expect(isSolid(rooms[room]!, prize!.x, prize!.y)).toBe(false);
				for (let { species, x, y } of foes) {
					expect(species).not.toBe("guard");
					expect(Math.hypot(x - prize!.x, y - prize!.y)).toBeGreaterThanOrEqual(THEFT.around);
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

/** The reason a mission ended in defeat, or null while it goes on or once it is won. */
function lossOf(god: GodId, ...happenings: Happening[]): string | null {
	let last = tell(god, accepted(god), ...happenings).news.at(-1);
	return last?.kind === "mission-lost" ? last.reason : null;
}

/** A foe of the mission falls to a spell. */
function burnt(cast: number): Happening {
	return { ...felled(true), with: "spell", cast } as Happening;
}

describe("the siege of Athena", () => {
	test("brings one wave after another, and is won with the last", () => {
		let all = Array.from({ length: SIEGE.waves.reduce((sum, foes) => sum + foes, 0) }, () =>
			felled(),
		);
		let { growth, news } = tell("athena", accepted("athena"), FIGHT, ...all);
		expect(news).toEqual([
			{ kind: "mission-began", god: "athena" },
			{ kind: "wave-fell", left: 1 },
			{ kind: "wave-fell", left: 0 },
			{ kind: "mission-won", god: "athena" },
		]);
		expect(growth.mission.state).toBe("won");
	});

	test("is lost by leaving the room", () => {
		expect(lossOf("athena", FIGHT, { kind: "fled", isMission: true })).toBe("fled");
	});
});

describe("the giant of Thor", () => {
	test("is won when it falls and lost by running from it", () => {
		expect(tell("thor", accepted("thor"), FIGHT, felled()).growth.mission.state).toBe("won");
		expect(lossOf("thor", FIGHT, { kind: "fled", isMission: true })).toBe("fled");
	});
});

describe("the theft of Hermes", () => {
	test("is won by reaching the prize and lost once a guard sees the thief", () => {
		let taken = tell("hermes", accepted("hermes"), { kind: "ventured" }, { kind: "achieved" });
		expect(taken.growth.mission.state).toBe("won");
		expect(lossOf("hermes", { kind: "ventured" }, FIGHT)).toBe("seen");
		expect(lossOf("hermes", { kind: "ventured" }, { kind: "fight", isMission: false })).toBeNull();
	});
});

describe("the bout of Pollux", () => {
	/** A hit on one of his foes. */
	function struck(by: "melee" | "spell", marks: ["fist"] | [] = []): Happening {
		return { kind: "struck", with: by, near: 1, isMission: true, marks };
	}

	test("is won with the fists alone", () => {
		let all = Array.from({ length: BOUT.foes }, () => felled());
		let { growth } = tell("pollux", accepted("pollux"), struck("melee", ["fist"]), ...all);
		expect(growth.mission.state).toBe("won");
	});

	test("is lost by a weapon or a spell", () => {
		expect(lossOf("pollux", FIGHT, struck("melee"))).toBe("weapon");
		expect(lossOf("pollux", FIGHT, struck("spell"))).toBe("weapon");
	});
});

describe("the crossing of Skadi", () => {
	test("is won at the stairs, and lost by the first attack that lands", () => {
		let start: Happening = { kind: "ventured" };
		let won = tell("skadi", accepted("skadi"), start, { kind: "achieved" });
		expect(won.growth.mission.state).toBe("won");
		expect(lossOf("skadi", start, { kind: "attacked", result: "wounded" })).toBe("caught");
		expect(lossOf("skadi", start, { kind: "attacked", result: "stopped" })).toBe("caught");
	});

	test("goes on after a block, a roll, or running from a room", () => {
		let start: Happening = { kind: "ventured" };
		for (let result of ["blocked", "parried", "dodged"] as const) {
			expect(lossOf("skadi", start, { kind: "attacked", result })).toBeNull();
		}
		expect(lossOf("skadi", start, { kind: "fled", isMission: false })).toBeNull();
	});
});

describe("the group of Illapa", () => {
	test("is won when all fall to one spell", () => {
		let all = Array.from({ length: CLUSTER.foes }, () => burnt(4));
		expect(tell("illapa", accepted("illapa"), FIGHT, ...all).growth.mission.state).toBe("won");
	});

	test("is lost when two spells share it, or a weapon takes one", () => {
		expect(lossOf("illapa", FIGHT, burnt(4), burnt(5))).toBe("apart");
		expect(lossOf("illapa", FIGHT, burnt(4), { kind: "cast", isBasic: true })).toBe("apart");
		expect(lossOf("illapa", FIGHT, felled())).toBe("apart");
	});

	test("can be tried again and again while nobody has fallen", () => {
		let cast: Happening = { kind: "cast", isBasic: true };
		expect(lossOf("illapa", FIGHT, cast, cast)).toBeNull();
	});
});

describe("the group of Ogún", () => {
	test("comes up to the character at any depth, so one swing can reach three", () => {
		for (let floor = 3; floor <= 90; floor++) {
			let plan = planMission(
				{ state: "taken", tries: 0, god: "ogun", floor },
				{
					rooms: createFloor(5, { floor }),
					seed: 5,
					species: speciesOn(stratumOf(5, floor), floor),
				},
			)!;
			for (let { species } of plan.stages[0]!.foes) {
				expect(SPECIES[species].keeps, `${species} of floor ${floor}`).toBeUndefined();
			}
		}
	});

	/** One of the group falls to a swing. */
	function cut(swing: number): Happening {
		return { ...felled(), swing } as Happening;
	}

	test("is won by the swing that fells three, whoever is left", () => {
		let all = Array.from({ length: REAPING.once }, () => cut(7));
		expect(tell("ogun", accepted("ogun"), FIGHT, ...all).growth.mission.state).toBe("won");
	});

	test("still can be won after some fall apart, while enough are left", () => {
		let one = cut(1);
		expect(lossOf("ogun", FIGHT, one, cut(2))).toBeNull();
		let all = [one, felled(), cut(3), cut(3), cut(3)];
		expect(tell("ogun", accepted("ogun"), FIGHT, ...all).growth.mission.state).toBe("won");
	});

	test("is lost once no swing can fell three", () => {
		expect(lossOf("ogun", FIGHT, cut(1), cut(2), cut(3), cut(4))).toBe("apart");
		expect(lossOf("ogun", FIGHT, cut(1), cut(1), felled())).toBe("apart");
	});
});

describe("the group of Shu", () => {
	test("is lost to any hit that is not dodged or blocked", () => {
		let all = Array.from({ length: BREEZE.foes }, () => felled());
		expect(tell("shu", accepted("shu"), FIGHT, ...all).growth.mission.state).toBe("won");
		expect(lossOf("shu", FIGHT, { kind: "attacked", result: "wounded" })).toBe("caught");
		expect(lossOf("shu", FIGHT, { kind: "attacked", result: "stopped" })).toBe("caught");
		expect(lossOf("shu", FIGHT, { kind: "attacked", result: "blocked" })).toBeNull();
		expect(lossOf("shu", FIGHT, { kind: "attacked", result: "dodged" })).toBeNull();
	});
});

describe("the ground of Pachamama", () => {
	test("begins on stepping on it, and is won with the last wave", () => {
		let count = FIELD.waves.reduce((sum, foes) => sum + foes, 0);
		let all = Array.from({ length: count }, () => felled());
		let { growth, news } = tell("pachamama", accepted("pachamama"), { kind: "ventured" }, ...all);
		expect(news.map(({ kind }) => kind)).toEqual([
			"mission-began",
			"wave-fell",
			"wave-fell",
			"mission-won",
		]);
		expect(growth.mission.state).toBe("won");
	});

	test("is lost by leaving it", () => {
		expect(lossOf("pachamama", { kind: "ventured" }, { kind: "strayed" })).toBe("strayed");
	});
});

describe("the undead of Amaterasu", () => {
	test("are the ones of the floor, or some from the caves where none lives", () => {
		for (let floor = 3; floor <= 73; floor++) {
			let plan = planMission(
				{ state: "taken", tries: 0, god: "amaterasu", floor },
				{
					rooms: createFloor(5, { floor }),
					seed: 5,
					species: speciesOn(stratumOf(5, floor), floor),
				},
			)!;
			let dead = new Set(["skeleton", "archer", "drowned", "smith-shade", "fallen", "wight"]);
			for (let { species } of plan.stages[0]!.foes)
				expect(dead.has(species) || monsterOf(species)?.isUndead === true).toBe(true);
		}
	});
});

describe("the champion of Morrigan", () => {
	test("has to be poisoned when it falls, whatever it falls to", () => {
		let poisoned = { ...felled(), isPoisoned: true } as Happening;
		expect(tell("morrigan", accepted("morrigan"), FIGHT, poisoned).growth.mission.state).toBe(
			"won",
		);
		expect(lossOf("morrigan", FIGHT, felled())).toBe("clean");
		expect(lossOf("morrigan", FIGHT, felled(false))).toBeNull();
	});
});

describe("the group of Hades", () => {
	/** A hit on one of the group. */
	function struck(by: "melee" | "bow" | "spell" | "ally" | "returned"): Happening {
		return { kind: "struck", with: by, near: 1, isMission: true, marks: [] };
	}

	test("is won by the allies, and lost by a single blow of the character", () => {
		let all = Array.from(
			{ length: PROXY.foes },
			() => ({ ...felled(), with: "ally" }) as Happening,
		);
		let end = tell("hades", accepted("hades"), FIGHT, struck("ally"), ...all);
		expect(end.growth.mission.state).toBe("won");
		for (let by of ["melee", "bow", "spell"] as const) {
			expect(lossOf("hades", FIGHT, struck(by))).toBe("weapon");
		}
		expect(lossOf("hades", FIGHT, struck("returned"))).toBeNull();
	});
});

describe("the pack of Cernunnos", () => {
	/** Everyone in the group falls, the last of them with an animal in the room or without one. */
	function falls(isEscorted: boolean): Happening[] {
		let one = felled() as Extract<Happening, { kind: "felled" }>;
		let last: Happening = { ...one, isEscorted };
		return [...Array.from({ length: PACK.foes - 1 }, () => felled()), last];
	}

	test("is won with an animal in the room when the last one falls, whoever strikes it", () => {
		let end = tell("cernunnos", accepted("cernunnos"), FIGHT, ...falls(true));
		expect(end.growth.mission.state).toBe("won");
	});

	test("is lost with none there, or once an animal falls on the way", () => {
		expect(lossOf("cernunnos", FIGHT, ...falls(false))).toBe("alone");
		expect(lossOf("cernunnos", FIGHT, felled(), { kind: "mourned" })).toBe("mourned");
	});

	test("an animal that falls before the group wakes up costs nothing", () => {
		let end = tell("cernunnos", accepted("cernunnos"), { kind: "mourned" });
		expect(end.growth.mission.state).toBe("taken");
	});
});

describe("the group of Odin", () => {
	/** One of the group falls to a rune, or to anything else. */
	function falls(isWritten: boolean): Happening {
		let one = felled() as Extract<Happening, { kind: "felled" }>;
		return isWritten ? { ...one, with: "spell", spell: "blast-rune" } : one;
	}

	test("is won once enough fell to runes, and tells how many are left", () => {
		let end = tell("odin", accepted("odin"), FIGHT, falls(true), falls(false), falls(true));
		expect(end.growth.mission.state).toBe("taken");
		expect(end.trip.attempt).toMatchObject({ left: 1, spare: 1 });
		expect(end.news).toContainEqual({ kind: "closer", god: "odin", left: 1 });
		let all = [falls(true), falls(false), falls(true), falls(false), falls(true)];
		expect(tell("odin", accepted("odin"), FIGHT, ...all).growth.mission.state).toBe("won");
	});

	test("is lost when too few are left to write about", () => {
		expect(lossOf("odin", FIGHT, falls(false), falls(false))).toBeNull();
		expect(lossOf("odin", FIGHT, falls(false), falls(false), falls(false))).toBe("apart");
	});

	test("a spell of another branch, and an ally's blow, are not runes", () => {
		let one = felled() as Extract<Happening, { kind: "felled" }>;
		let spark: Happening = { ...one, with: "spell", spell: "spark" };
		let guardian: Happening = { ...one, with: "ally", spell: "valkyrie" };
		expect(lossOf("odin", FIGHT, spark, guardian, falls(false))).toBe("apart");
	});
});

describe("the way down of Loki", () => {
	const START: Happening = { kind: "ventured" };
	const THERE: Happening = { kind: "achieved" };

	test("is won at the stairs with enough foes left behind, in one room or in several", () => {
		let slips: Happening[] = [
			{ kind: "slipped", foes: 2 },
			{ kind: "slipped", foes: 1 },
		];
		let end = tell("loki", accepted("loki"), START, ...slips, THERE);
		expect(end.growth.mission.state).toBe("won");
		expect(end.news).toContainEqual({ kind: "closer", god: "loki", left: 1 });
		let crowd: Happening = { kind: "slipped", foes: 9 };
		expect(tell("loki", accepted("loki"), START, crowd, THERE).growth.mission.state).toBe("won");
	});

	test("goes on at the stairs with too few, and before them with enough", () => {
		let few = tell("loki", accepted("loki"), START, { kind: "slipped", foes: 1 }, THERE);
		expect(few.growth.mission.state).toBe("taken");
		expect(few.trip.attempt?.left).toBe(ESCAPADE.foes - 1);
		let enough = tell("loki", accepted("loki"), START, { kind: "slipped", foes: 3 });
		expect(enough.growth.mission.state).toBe("taken");
		expect(enough.trip.attempt?.left).toBe(0);
	});

	test("only a wound loses it", () => {
		expect(lossOf("loki", START, { kind: "attacked", result: "wounded" })).toBe("caught");
		for (let result of ["stopped", "blocked", "dodged"] as const) {
			expect(lossOf("loki", START, { kind: "attacked", result })).toBeNull();
		}
		expect(lossOf("loki", START, { kind: "fled", isMission: false })).toBeNull();
	});
});

describe("the one in armor of Hephaestus", () => {
	test("has to fall while the weapon is enchanted", () => {
		let one = felled() as Extract<Happening, { kind: "felled" }>;
		let end = tell("hephaestus", accepted("hephaestus"), FIGHT, { ...one, isEnchanted: true });
		expect(end.growth.mission.state).toBe("won");
		expect(lossOf("hephaestus", FIGHT, { ...one, isEnchanted: false })).toBe("cold");
	});
});

describe("the group of Poseidon", () => {
	/** One of the group falls, soaked or dry. */
	function falls(isSoaked: boolean): Happening {
		return { ...(felled() as Extract<Happening, { kind: "felled" }>), isSoaked };
	}

	test("is won once enough fell soaked, whatever beat them", () => {
		let end = tell("poseidon", accepted("poseidon"), FIGHT, falls(true), falls(false));
		expect(end.trip.attempt).toMatchObject({ left: 1, spare: 1 });
		expect(end.news).toContainEqual({ kind: "closer", god: "poseidon", left: 1 });
		let ally: Happening = { ...falls(true), with: "ally" } as Happening;
		let all = [falls(true), falls(false), ally];
		expect(tell("poseidon", accepted("poseidon"), FIGHT, ...all).growth.mission.state).toBe("won");
	});

	test("is lost when too few are left to soak", () => {
		expect(lossOf("poseidon", FIGHT, falls(false), falls(false))).toBeNull();
		expect(lossOf("poseidon", FIGHT, falls(false), falls(false), falls(false))).toBe("apart");
	});
});

describe("the group of Hecate", () => {
	/** A spell reaches one of the group. */
	function met(spell: SpellId): Happening {
		return { kind: "struck", with: "spell", near: 1, isMission: true, spell };
	}

	/** Everyone in the group falls, by any means. */
	const FALLS = Array.from({ length: CROSSROADS.foes }, () => felled());

	/** What comes of the mission for someone who knows some spells. */
	function endOf(known: number, ...happenings: Happening[]) {
		let growth = accepted("hecate");
		let trip: Trip = { ...newTrip(), floor: 6 };
		let news: GrowthNews[] = [];
		for (let happening of [FIGHT, ...happenings]) {
			let after = witness({ god: "hecate", growth, trip, known }, happening);
			({ growth, trip } = after);
			news.push(...after.news);
		}
		return { state: growth.mission.state, news };
	}

	test("is won once three different spells reached it, whoever they reached and whatever finishes it", () => {
		let spells = [met("fireball"), met("shard"), met("spark")];
		expect(endOf(3, ...spells, ...FALLS).state).toBe("won");
		expect(
			endOf(3, met("spark"), ...FALLS.slice(1), met("fireball"), met("shard"), felled()),
		).toMatchObject({
			state: "won",
		});
	});

	test("takes any spells, not only the ones she gave", () => {
		let spells = [met("storm"), met("ice-prison"), met("spark")];
		expect(endOf(3, ...spells, ...FALLS).state).toBe("won");
	});

	test("asks for no more spells than the character knows", () => {
		expect(endOf(2, met("fireball"), met("shard"), ...FALLS).state).toBe("won");
		expect(endOf(1, met("fireball"), ...FALLS).state).toBe("won");
		expect(endOf(0, ...FALLS).state).toBe("won");
	});

	test("is lost when the last one falls before every spell was seen", () => {
		let { news, state } = endOf(3, met("fireball"), met("fireball"), met("shard"), ...FALLS);
		expect(state).toBe("open");
		expect(news.at(-1)).toEqual({ kind: "mission-lost", god: "hecate", reason: "alike" });
	});

	test("says how many are missing each time a new one arrives, and only then", () => {
		let { news } = endOf(3, met("fireball"), met("fireball"), met("shard"), met("spark"));
		expect(news.flatMap((one) => (one.kind === "spell-met" ? [one.left] : []))).toEqual([2, 1, 0]);
	});
});
