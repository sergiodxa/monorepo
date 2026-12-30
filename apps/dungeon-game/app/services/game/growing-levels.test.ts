/**
 * The whole way to a new level, for each god: the statue offers the mission, the character goes down to
 * its floor, does what the god asks, walks home, and rises at the statue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { wound } from "../../test/foes";
import { goDown, goHome, growthAt, readyProgress } from "../../test/game";
import { landingBy, paceOf, planHeist } from "../../test/heist";

import type { GrowthNews } from "./growth/types";
import type { Foe, GodId, Side } from "./types";

import { createAlly } from "./allies/state";
import { FIXED_STEP } from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { createFoe } from "./foes/create";
import { fieldOn } from "./growing";
import { MISSION_SCORE } from "./growth/balance";
import { amountOf, featsOf } from "./growth/feats";
import { isCrossing } from "./growth/missions";
import { gateAt } from "./growth/prayer";
import { bestow } from "./magic/boons";
import { isBlocked } from "./movement";
import { hurt } from "./strikes";
import { GODS } from "./types";
import { soak } from "./weapons/effects";

/** The deepest floor reached before the mission, which is where it waits. */
const FLOOR = 4;

/** How the god of each mission wants its foes beaten. */
const BLOWS: Readonly<Record<GodId, (game: Game, foe: Foe) => void>> = {
	tyr: wound,
	neith: wound,
	kagutsuchi: burn,
	athena: wound,
	thor: wound,
	hermes: (game) => {
		let { hero, prize, room } = game;
		Object.assign(hero, landingBy(room, Object.keys(room.doors)[0] as Side));
		let way = planHeist(room, hero, { guards: room.foes, prize: prize! })!;
		for (let time = 0; time < 30 && game.prize !== null; time += FIXED_STEP) {
			game.step({ ...NO_CONTROLS, move: paceOf(way, hero, time) });
		}
	},
	pollux: (game, foe) => {
		Object.assign(game.progress.gear, { left: null, right: null });
		wound(game, foe);
	},
	skadi: (game) => {
		let { id, fixtures } = game.rooms.find((room) =>
			room.fixtures.some(({ kind }) => kind === "stairs-down"),
		)!;
		let { x, y } = fixtures.find(({ kind }) => kind === "stairs-down")!;
		game.current = id;
		Object.assign(game.hero, { x, y: y + 20 });
		game.step(NO_CONTROLS);
	},
	illapa: burn,
	hecate: (game, foe) => {
		for (let spell of ["fireball", "shard", "spark"] as const) {
			hurt(game, foe, { power: 0.01, direction: { x: 0, y: -1 } }, 0, { harm: "spell", spell });
		}
		wound(game, foe);
	},
	shu: wound,
	pachamama: (game, foe) => {
		if (game.field === null) return;
		Object.assign(game.hero, { x: game.field.x, y: game.field.y });
		if (game.trip.attempt === null) game.step(NO_CONTROLS);
		else if (foe !== undefined) wound(game, foe);
	},
	amaterasu: wound,
	morrigan: (game, foe) => {
		foe.poisoned = 5;
		wound(game, foe);
	},
	hades: (game, foe) => {
		hurt(game, foe, { power: 1e9, direction: { x: 0, y: -1 } }, 0, {
			harm: "ally",
			spell: "skeleton-warrior",
		});
	},
	ogun: (game, foe) => {
		hurt(game, foe, { power: 1e9, direction: { x: 0, y: -1 } }, 0, { harm: "melee", swing: 1 });
	},
	cernunnos: (game, foe) => {
		if (game.allies.length === 0) {
			game.allies.push(createAlly("wolf", { x: game.hero.x, y: game.hero.y }, { life: 1e6 }));
		}
		wound(game, foe);
	},
	poseidon: (game, foe) => {
		soak(foe, 3);
		wound(game, foe);
	},
	odin: (game, foe) => {
		let rune = { harm: "spell", spell: "blast-rune" } as const;
		hurt(game, foe, { power: 1e9, direction: { x: 0, y: -1 } }, 0, rune);
	},
	loki: (game, foe) => {
		let end = game.rooms.find(({ fixtures }) => fixtures.some(isWayDown))!;
		let middle = game.rooms.find(({ id }) => id !== 0 && id !== end.id)!;
		middle.foes = [1, 2, 3].map((id) => {
			let one = createFoe(id, "skeleton", { x: 80 + id * 20, y: 80 });
			one.action = { kind: "rest", time: 0, length: 60 };
			return one;
		});
		for (let room of [middle, end]) {
			game.current = room.id;
			Object.assign(game.hero, { x: 40, y: 150 });
			if (room === end) room.foes = [];
			game.step(NO_CONTROLS);
		}
		BLOWS.skadi(game, foe);
	},
	hephaestus: (game, foe) => {
		bestow(game.hero, {
			spell: "enchanted-edge",
			power: 1,
			effects: new Set<never>(),
			length: 9,
			uses: 9,
		});
		wound(game, foe);
	},
};

/** Whether a fixture is the stairs to the next floor. */
function isWayDown({ kind }: { kind: string }): boolean {
	return kind === "stairs-down";
}

/** Takes a foe down with a spell, the same one for all of them. */
function burn(game: Game, foe: Foe): void {
	hurt(game, foe, { power: 1e9, direction: { x: 0, y: -1 } }, 0, { harm: "spell", cast: 1 });
}

/** Uses a fixture of the room with the button. */
function use(game: Game, kind: "statue" | "stairs-up"): void {
	let { x, y } = game.room.fixtures.find((fixture) => fixture.kind === kind)!;
	Object.assign(game.hero, { x, y: y + 14 });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Prays, and answers yes to everything until the god is done, telling each step. */
function pray(game: Game): string[] {
	let steps: string[] = [];
	for (use(game, "statue"); game.prayer !== null; game.answerPrayer(true)) {
		steps.push(game.prayer.step);
	}
	return steps;
}

/** A character at home whose god is about to offer the first mission. */
function believer(god: GodId, seed: number): Game {
	let progress = { ...readyProgress(), god, day: 1, deepest: FLOOR, visited: [1, FLOOR] };
	progress.attributes.strength = MISSION_SCORE - 1;
	progress.pending.strength = 30;
	progress.growth.record.feats[god] = amountOf(god, featsOf(god)[0]!);
	progress.growth.record.deeds.melee = 100;
	return new Game(seed, progress);
}

/** Goes down to the mission's floor and stands in the room where its foes wait. */
function findMission(game: Game): Foe[] {
	goDown(game);
	game.travelTo(FLOOR);
	game.step(NO_CONTROLS);
	let field = fieldOn(game.rooms);
	if (field !== null) game.current = field.room;
	let den = game.rooms.find(({ foes }) => foes.some(({ isMission }) => isMission));
	if (den === undefined) return [];
	game.current = den.id;
	return den.foes.filter(({ isMission }) => isMission);
}

/** Does what the god asks for, foe by foe and wave by wave. */
function fulfill(game: Game, god: GodId): void {
	for (let blow = 0; blow < 60 && game.progress.growth.mission.state === "taken"; blow++) {
		let foe = game.room.foes.find(({ isMission }) => isMission === true) ?? game.room.foes[0];
		BLOWS[god](game, foe!);
	}
}

/** Begins the mission, and leaves it there. */
function begin(game: Game, god: GodId): void {
	if (god === "hermes") {
		Object.assign(game.hero, landingBy(game.room, Object.keys(game.room.doors)[0] as Side));
	}
	if (god === "pachamama") BLOWS.pachamama(game, game.room.foes[0]!);
	let isAcross = isCrossing(god);
	if (god === "hermes" || isAcross) {
		if (isAcross) game.current = game.room.doors[Object.keys(game.room.doors)[0] as "up"]!;
		game.room.foes = isAcross ? [] : game.room.foes;
		game.step(NO_CONTROLS);
	} else game.alert();
}

/** The news of growth since the last time. */
function newsOf(game: Game): GrowthNews["kind"][] {
	return game.takeEvents().flatMap(({ news }) => (news === undefined ? [] : [news.kind]));
}

/** Goes from the mission's floor back home. */
function walkHome(game: Game): void {
	game.travelTo(1);
	use(game, "stairs-up");
	goHome(game);
}

describe.each(GODS)("the mission of %s", (god) => {
	test.each([3, 11, 29])("goes from the offer to the second level, on seed %i", (seed) => {
		let game = believer(god, seed);
		expect(pray(game)).toEqual(["written", "offer"]);
		expect(game.progress.growth.mission).toMatchObject({ state: "taken", god, floor: FLOOR });
		let written = { ...game.progress.attributes };

		findMission(game);
		fulfill(game, god);
		expect(newsOf(game)).toEqual(expect.arrayContaining(["mission-began", "mission-won"]));

		walkHome(game);
		expect(pray(game)).toEqual(expect.arrayContaining(["ask", "risen", "feat", "choose"]));

		let { attributes, growth } = game.progress;
		expect(growth.layers).toHaveLength(1);
		expect(growth.layers[0]!.strength).toBeGreaterThanOrEqual(written.strength);
		expect(growth.skills).toHaveLength(1);
		expect(growth.mission.state).toBe("open");
		expect(attributes.strength).toBe(0);
		expect(gateAt(16, growth, 15)).toBeNull();
	});

	test("is offered again after leaving the dungeon halfway", () => {
		let game = believer(god, 11);
		pray(game);
		findMission(game);
		begin(game, god);
		expect(newsOf(game)).toContain("mission-began");

		game.current = 0;
		walkHome(game);
		expect(newsOf(game)).toContain("mission-lost");
		expect(pray(game)).toContain("offer");
		expect(game.progress.growth.mission.state).toBe("taken");
		expect(findMission(game).length > 0).toBe(!isCrossing(god) && god !== "pachamama");
	});
});

describe("the group of Illapa", () => {
	/** A follower of Illapa with the spell they were given, beside the group of a floor. */
	function besideGroup(floor: number, seed: number): Game {
		let magic = { ...readyProgress().magic };
		let progress = {
			...readyProgress(),
			god: "illapa" as const,
			deepest: floor,
			visited: [1, floor],
		};
		progress.growth = growthAt(Math.ceil(floor / 15));
		for (let layer of progress.growth.layers) layer.magic = MISSION_SCORE;
		progress.attributes.magic = MISSION_SCORE;
		progress.magic = { ...magic, slots: [{ spell: "spark", level: 1, uses: 0 }, null, null] };
		progress.growth.mission = { state: "taken", tries: 0, god: "illapa", floor };
		let game = new Game(seed, progress);
		goDown(game);
		game.travelTo(floor);
		game.current = game.rooms.find(({ foes }) => foes.some(({ isMission }) => isMission))!.id;
		return game;
	}

	test.each([13, 28, 43, 58, 63, 73])("waits close together on floor %i", (floor) => {
		for (let seed = 1; seed <= 25; seed++) {
			let { foes } = besideGroup(floor, seed).room;
			let group = foes.filter(({ isMission }) => isMission);
			for (let one of group) {
				for (let other of group) {
					let away = Math.hypot(one.x - other.x, one.y - other.y);
					expect(away, `seed ${seed}`).toBeLessThanOrEqual(64);
				}
			}
		}
	});

	/** Whether one bolt from a side of one of the group ends all of it; false when that side is not clear. */
	function fallsFrom(floor: number, seed: number, index: number, side: number): boolean {
		let game = besideGroup(floor, seed);
		let { x, y } = game.room.foes[index]!;
		let beside = { x: x + 24 * side, y };
		if (isBlocked(game, beside)) return false;
		Object.assign(game.hero, beside);
		game.takeEvents();
		let aim = { x: -side, y: 0 };
		game.step({ ...NO_CONTROLS, aim, spells: [true, false, false] });
		for (let step = 0; step < 30; step++) game.step({ ...NO_CONTROLS, aim });
		return newsOf(game).includes("mission-won");
	}

	test.each([13, 28, 43, 58, 63, 73])("falls to one bolt on floor %i", (floor) => {
		let sides = [0, 1, 2].flatMap((index) => [-1, 1].map((side) => [index, side] as const));
		for (let seed = 1; seed <= 8; seed++) {
			let isWon = sides.some(([index, side]) => fallsFrom(floor, seed, index, side));
			expect(isWon, `seed ${seed}`).toBe(true);
		}
	});
});
