/**
 * The meetings with every animal after the capybara, played with the buttons: how each one is won, and how one is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Controls } from "../types";

import { hold, press } from "../../../test/arena";
import { goDown, growthAt, readyProgress, startGame } from "../../../test/game";
import { Game } from "../engine";
import { fits, wayTo } from "../movement";
import { TILE } from "../world/geometry";

import type { MountId } from "./kinds";
import type { WaitingMount } from "./state";

import {
	ARMADILLO,
	BEETLE,
	BOAR,
	FOX,
	HARE,
	LIZARD,
	LLAMA,
	OTTER,
	PORCUPINE,
	SKUNK,
} from "./balance";
import { animalIn } from "./finding";
import { MOUNTS } from "./kinds";
import { noMounts } from "./state";
import { between, isClear } from "./steps";

/** Common floors of every stratum. */
const FLOORS = [
	4, 6, 7, 8, 9, 11, 12, 13, 17, 18, 19, 21, 22, 23, 24, 26, 27, 28, 32, 33, 34, 36, 37, 38, 39, 41,
	42, 43, 47, 48, 49, 51, 52, 53, 54, 56, 57, 58, 62, 63, 64, 66, 67, 68, 69, 71, 72, 73,
] as const;

/** Seconds of play before a chase counts as one nobody wins. */
const LONG = 40;

/** A trip in the room of an animal of a kind, with every other one found. */
function before(kind: MountId, seed = 3): { game: Game; animal: WaitingMount } {
	let others = MOUNTS.filter((one) => one !== kind);
	let progress = { ...readyProgress(), growth: growthAt(40) };
	progress.mounts = { ...noMounts(), found: others, chosen: "capybara" };
	let game = new Game(seed, progress);
	goDown(game);
	for (let floor of FLOORS) {
		game.travelTo(floor);
		let animal = progress.mounts.waiting.find((one) => one.floor === floor && one.kind === kind);
		if (animal === undefined) continue;
		game.current = animal.room;
		return { game, animal };
	}
	throw new Error(`No floor has the ${kind}`);
}

/** Puts the character at a distance from an animal, where there is room to stand. */
function stand(game: Game, animal: WaitingMount, far: number): void {
	Object.assign(game.hero, { x: animal.x + far, y: animal.y });
	hold(game, {}, 1 / 60);
}

/** The keys that go to an animal around what stands between. */
function towards(game: Game, animal: WaitingMount): Partial<Controls> {
	return { move: wayTo(game.room, game.hero, animal) };
}

describe("the hare", () => {
	test("runs from whoever comes close, and the button finds nothing while it does", () => {
		let { animal, game } = before("hare");
		stand(game, animal, 30);
		let from = { x: animal.x, y: animal.y };
		hold(game, {}, 0.2);
		expect(game.room.animal?.mood).toBe("dashing");
		expect(game.nearby()?.kind).not.toBe("animal");
		expect(Math.hypot(animal.x - from.x, animal.y - from.y)).toBeGreaterThan(15);
	});

	test.each([1, 2, 3, 5, 7, 8])("is caught by whoever follows it, on seed %i", (seed) => {
		let { animal, game } = before("hare", seed);
		stand(game, animal, 30);
		let isCaught = false;
		for (let time = 0; time < LONG && !isCaught; time += 1 / 60) {
			hold(game, towards(game, animal), 1 / 60);
			if (game.nearby()?.kind !== "animal") continue;
			isCaught = press(game, "dodge", 0.05).includes("mount-found");
		}
		expect(isCaught).toBe(true);
		expect(game.hero.mount).toMatchObject({ kind: "hare", isRidden: true });
	});

	test("never leaves its room by a door", () => {
		for (let seed of [1, 2, 3, 4, 5, 6]) {
			let { animal, game } = before("hare", seed);
			for (let time = 0; time < 10; time += 1 / 60) {
				hold(game, towards(game, animal), 1 / 60);
				expect(animal.x).toBeGreaterThan(0);
				expect(animal.x).toBeLessThan(game.room.tiles[0]!.length * TILE);
				if (animalIn(game, game.room) === null) break;
			}
		}
	});

	test("goes away when nobody catches it in time", () => {
		let { animal, game } = before("hare");
		stand(game, animal, 30);
		hold(game, {}, HARE.patience + 2);
		expect(animalIn(game, game.room)).toBeNull();
		expect(game.progress.mounts.found).not.toContain("hare");
	});

	test("goes away from whoever leaves its room after a scare, and never before one", () => {
		let { animal, game } = before("hare");
		let home = animal.room;
		game.current = 0;
		hold(game, {}, 0.1);
		expect(animalIn(game, { id: home })).not.toBeNull();
		game.current = home;
		stand(game, animal, 30);
		game.current = 0;
		hold(game, {}, 0.1);
		expect(animalIn(game, { id: home })).toBeNull();
	});
});

describe("the armadillo", () => {
	test("waits in a room with a fight, and stays in its ball while there is one", () => {
		let { animal, game } = before("armadillo");
		expect(game.room.world?.kind).toBe("combat");
		expect(game.room.foes.length).toBeGreaterThan(0);
		game.progress.cheats.life = true;
		stand(game, animal, 18);
		hold(game, {}, ARMADILLO.wait + 0.5);
		expect(game.room.animal?.mood).toBe("waiting");
		expect(game.nearby()?.kind).not.toBe("animal");
	});

	test("opens for whoever waits beside it in a quiet room", () => {
		let { animal, game } = before("armadillo");
		game.room.foes = [];
		stand(game, animal, 18);
		hold(game, {}, ARMADILLO.wait - 0.5);
		expect(game.nearby()?.kind).not.toBe("animal");
		hold(game, {}, 1);
		expect(game.nearby()?.kind).toBe("animal");
		expect(press(game, "dodge", 0.05)).toContain("mount-found");
		expect(game.hero.mount).toMatchObject({ kind: "armadillo", hearts: 4 });
	});

	test("closes again with a blow or when it is left alone", () => {
		let { animal, game } = before("armadillo");
		game.room.foes = [];
		stand(game, animal, 18);
		hold(game, {}, ARMADILLO.wait + 0.2);
		press(game, "right", 0.1);
		expect(game.room.animal?.mood).toBe("waiting");
		hold(game, {}, ARMADILLO.wait + 1.5);
		expect(game.room.animal?.mood).toBe("open");
		let away = ARMADILLO.far + 10;
		stand(game, animal, animal.x < 160 ? away : -away);
		expect(game.room.animal?.mood).toBe("waiting");
	});
});

/** Puts the character beside an animal at a distance, on whichever side there is room and nothing between them. */
function standNear(game: Game, animal: WaitingMount, far: number): void {
	for (let turn = 0; turn < 32; turn++) {
		let angle = (turn / 32) * Math.PI * 2;
		let at = { x: animal.x + Math.cos(angle) * far, y: animal.y + Math.sin(angle) * far };
		if (!isClear(game.room, animal, at)) continue;
		Object.assign(game.hero, at);
		hold(game, {}, 1 / 60);
		return;
	}
	throw new Error("No room to stand");
}

/** Walks up to an animal and uses the button when it is within reach. */
function comeUp(game: Game, animal: WaitingMount): string[] {
	for (let time = 0; time < 8 && game.nearby()?.kind !== "animal"; time += 1 / 60) {
		hold(game, towards(game, animal), 1 / 60);
	}
	return press(game, "dodge", 0.05);
}

/** Walks away from an animal, around the room, until it opens. It answers whether it did. */
function walkAbout(game: Game, animal: WaitingMount): boolean {
	let corners = [
		[90, 100],
		[230, 100],
		[230, 160],
		[90, 160],
	].map(([x, y]) => ({ x: x!, y: y! }));
	corners.sort((one, other) => between(other, animal) - between(one, animal));
	let at = 0;
	for (let time = 0; time < LONG; time += 1 / 60) {
		if (game.room.animal?.mood === "open") return true;
		let goal = corners[at % corners.length]!;
		if (between(game.hero, goal) < 12 || time > (at + 1) * 5) at++;
		hold(game, { move: wayTo(game.room, game.hero, goal) }, 1 / 60);
	}
	return false;
}

describe("the lizard", () => {
	test("hides from whoever moves near it, and the button finds nothing", () => {
		let { animal, game } = before("lizard");
		standNear(game, animal, 50);
		expect(hold(game, { move: { x: 0, y: 1 } }, 0.1)).toContain("mount-startled");
		expect(game.room.animal?.mood).toBe("hidden");
		expect(game.nearby()?.kind).not.toBe("animal");
	});

	test.each([1, 3, 4, 5, 7, 8])("comes up to whoever stands still, on seed %i", (seed) => {
		let { animal, game } = before("lizard", seed);
		standNear(game, animal, 60);
		hold(game, { move: { x: 0, y: 1 } }, 0.05);
		hold(game, {}, LIZARD.wait + 60 / LIZARD.walk + 1);
		expect(game.nearby()?.kind).toBe("animal");
		expect(press(game, "dodge", 0.05)).toContain("mount-found");
		expect(game.hero.mount).toMatchObject({ kind: "lizard", isRidden: true });
	});

	test("goes back to its crack when they move before it arrives", () => {
		let { animal, game } = before("lizard");
		let home = { x: animal.x, y: animal.y };
		standNear(game, animal, 70);
		hold(game, {}, LIZARD.wait + 0.5);
		expect(game.room.animal?.mood).toBe("coming");
		hold(game, { move: { x: 0, y: 1 } }, 0.05);
		hold(game, {}, 0.5);
		expect(game.room.animal?.mood).toBe("hidden");
		expect({ x: animal.x, y: animal.y }).toEqual(home);
	});

	test("waits again for whoever leaves its room", () => {
		let { animal, game } = before("lizard");
		standNear(game, animal, 50);
		hold(game, { move: { x: 0, y: 1 } }, 0.1);
		game.current = 0;
		hold(game, {}, 0.1);
		expect(animalIn(game, { id: animal.room })).not.toBeNull();
	});
});

describe("the otter", () => {
	test.each([1, 2, 3, 5, 7, 8])("is won by rolling along with it, on seed %i", (seed) => {
		let { animal, game } = before("otter", seed);
		standNear(game, animal, 60);
		let played = 0;
		let time = 0;
		for (; time < LONG && game.room.animal?.mood !== "open"; time += 0.3) {
			let events = [
				...hold(game, { ...towards(game, animal), dodge: true }, 0.05),
				...hold(game, {}, 0.25),
			];
			played += events.filter((kind) => kind === "mount-played").length;
		}
		expect(played).toBe(OTTER.rolls);
		expect(time).toBeLessThan(12);
		expect(game.hero.mount?.isRidden).not.toBe(true);
		for (let more = 0; more < 5 && game.nearby()?.kind !== "animal"; more += 1 / 60) {
			hold(game, towards(game, animal), 1 / 60);
		}
		expect(press(game, "dodge", 0.05)).toContain("mount-found");
		expect(game.hero.mount).toMatchObject({ kind: "otter", isRidden: true });
	});

	test("counts one roll for each slide", () => {
		let { animal, game } = before("otter");
		standNear(game, animal, 60);
		press(game, "dodge", 0.05);
		hold(game, {}, 0.4);
		press(game, "dodge", 0.05);
		expect(game.room.animal?.rolls).toBe(1);
	});

	test("keeps playing with whoever does not roll, and never comes close enough to calm", () => {
		let { animal, game } = before("otter");
		standNear(game, animal, 60);
		hold(game, {}, 8);
		expect(game.room.animal).toMatchObject({ isPlaying: true, rolls: 0 });
		expect(game.nearby()?.kind).not.toBe("animal");
	});

	test("stays in its room, away from the doors", () => {
		for (let seed of [1, 2, 3, 4]) {
			let { animal, game } = before("otter", seed);
			for (let time = 0; time < 10; time += 1 / 60) {
				hold(game, towards(game, animal), 1 / 60);
				expect(animal.x).toBeGreaterThan(0);
				expect(animal.x).toBeLessThan(game.room.tiles[0]!.length * TILE);
				expect(fits(game.room, animal)).toBe(true);
			}
		}
	});
});

describe("the llama", () => {
	test("looks away from whoever comes up to it, and stays there", () => {
		let { animal, game } = before("llama");
		let from = { x: animal.x, y: animal.y };
		standNear(game, animal, 30);
		hold(game, {}, 3);
		expect(game.room.animal).toMatchObject({ mood: "waiting", hasNoticed: true });
		expect({ x: animal.x, y: animal.y }).toEqual(from);
		expect(game.nearby()?.kind).not.toBe("animal");
	});

	test.each([1, 2, 3, 5, 7, 8])("follows whoever leaves it at a walk, on seed %i", (seed) => {
		let { animal, game } = before("llama", seed);
		standNear(game, animal, 30);
		expect(walkAbout(game, animal)).toBe(true);
		expect(comeUp(game, animal)).toContain("mount-found");
		expect(game.hero.mount).toMatchObject({ kind: "llama", hearts: 5 });
	});

	test("stops for whoever runs", () => {
		let { animal, game } = before("llama");
		standNear(game, animal, 30);
		standNear(game, animal, LLAMA.leaves + 6);
		hold(game, {}, 0.05);
		expect(game.room.animal?.mood).toBe("coming");
		hold(game, { move: { x: 0, y: 1 }, run: true }, 0.05);
		expect(game.room.animal).toMatchObject({ mood: "waiting", hasNoticed: false });
	});
});

describe("a llama that something stops", () => {
	test.each([
		[2, 37],
		[3, 31],
		[3, 37],
		[4, 39],
	])("trusts whoever led it all the same, on seed %i and floor %i", (seed, floor) => {
		let progress = { ...readyProgress(), growth: growthAt(45) };
		let found = MOUNTS.filter((kind) => kind !== "llama");
		progress.mounts = { ...noMounts(), found };
		let game = new Game(seed, progress);
		game.travelTo(floor);
		let animal = progress.mounts.waiting.find((one) => one.floor === floor)!;
		game.current = animal.room;
		game.progress.cheats.life = true;
		standNear(game, animal, 30);
		expect(walkAbout(game, animal)).toBe(true);
		expect(comeUp(game, animal)).toContain("mount-found");
	});
});

describe("the skunk", () => {
	test.each([1, 2, 3, 5])("smells first, and lets whoever waits come close, on seed %i", (seed) => {
		let { animal, game } = before("skunk", seed);
		let { wounds } = game.hero;
		standNear(game, animal, 40);
		expect(game.room.animal?.mood).toBe("reeking");
		hold(game, {}, SKUNK.lasts - 0.5);
		expect(game.nearby()?.kind).not.toBe("animal");
		hold(game, {}, 0.6);
		expect(comeUp(game, animal)).toContain("mount-found");
		expect(game.hero.wounds).toBe(wounds);
	});

	test("smells again when somebody rolls beside it", () => {
		let { animal, game } = before("skunk");
		standNear(game, animal, 40);
		hold(game, {}, SKUNK.lasts + 0.1);
		expect(game.room.animal?.mood).toBe("open");
		standNear(game, animal, 40);
		expect(hold(game, { ...towards(game, animal), dodge: true }, 0.05)).toContain("mount-reeked");
	});
});

describe("the fox", () => {
	test.each([1, 2, 3, 5])("lets whoever walks come close, on seed %i", (seed) => {
		let { animal, game } = before("fox", seed);
		standNear(game, animal, 60);
		hold(game, {}, FOX.calm + 0.1);
		expect(comeUp(game, animal)).toContain("mount-found");
	});

	test("darts off from whoever runs, and leaves after a few scares", () => {
		let { animal, game } = before("fox");
		standNear(game, animal, 60);
		let run = { run: true };
		hold(game, {}, FOX.calm + 0.1);
		hold(game, { ...towards(game, animal), ...run }, 0.05);
		expect(game.room.animal?.mood).toBe("dashing");
		for (let time = 0; time < 20 && animalIn(game, game.room) !== null; time += 1 / 60) {
			hold(game, { ...towards(game, animal), ...run }, 1 / 60);
		}
		expect(animalIn(game, game.room)).toBeNull();
		expect(game.progress.mounts.found).not.toContain("fox");
	});
});

describe("the glowing beetle", () => {
	test.each([1, 2, 3, 5, 7, 8])(
		"stays once it is followed from corner to corner, on seed %i",
		(seed) => {
			let { animal, game } = before("beetle", seed);
			standNear(game, animal, 40);
			let flights = 0;
			for (let time = 0; time < LONG && game.room.animal?.mood !== "open"; time += 1 / 60) {
				let events = hold(game, towards(game, animal), 1 / 60);
				flights += events.filter((kind) => kind === "mount-startled").length;
				expect(fits(game.room, animal)).toBe(true);
			}
			expect(flights).toBeLessThanOrEqual(BEETLE.flights);
			expect(comeUp(game, animal)).toContain("mount-found");
		},
	);
});

describe("the boar", () => {
	test.each([1, 2, 3, 5, 7, 8])("tires when its charges are dodged, on seed %i", (seed) => {
		let { animal, game } = before("boar", seed);
		let { wounds } = game.hero;
		standNear(game, animal, 60);
		for (let time = 0; time < LONG && game.room.animal?.mood !== "open"; time += 1 / 60) {
			if (game.current !== animal.room) {
				game.current = animal.room;
				standNear(game, animal, 60);
			}
			let isNear = game.room.animal?.mood === "dashing" && between(game.hero, animal) < 45;
			if (!isNear) {
				let isAway =
					between(game.hero, animal) > BOAR.sees - 10 || !isClear(game.room, animal, game.hero);
				hold(game, isAway ? towards(game, animal) : {}, 1 / 60);
				continue;
			}
			let { x, y } = towards(game, animal).move!;
			let side = isClear(game.room, game.hero, {
				x: game.hero.x - y * 40,
				y: game.hero.y + x * 40,
			});
			let turn = side ? 1 : -1;
			hold(game, { move: { x: -y * turn, y: x * turn }, dodge: true }, 0.05);
		}
		expect(game.room.animal?.rolls).toBe(BOAR.dodges);
		expect(game.hero.wounds).toBe(wounds);
		hold(game, {}, 0.4);
		expect(comeUp(game, animal)).toContain("mount-found");
	});

	test("pushes whoever stands in its way, without a wound", () => {
		let { animal, game } = before("boar");
		let { wounds } = game.hero;
		standNear(game, animal, 60);
		let events = hold(game, {}, BOAR.rest + BOAR.aim + BOAR.run);
		expect(events).toContain("mount-bumped");
		expect(game.room.animal?.rolls).toBe(0);
		expect(game.hero.wounds).toBe(wounds);
	});
});

describe("the porcupine", () => {
	test.each([1, 2, 3, 5])("lowers its quills for whoever waits beside it, on seed %i", (seed) => {
		let { animal, game } = before("porcupine", seed);
		standNear(game, animal, 24);
		hold(game, {}, PORCUPINE.up - 0.3);
		expect(game.room.animal?.mood).toBe("bristling");
		expect(game.nearby()?.kind).not.toBe("animal");
		hold(game, {}, 0.5);
		expect(comeUp(game, animal)).toContain("mount-found");
	});

	test("raises them again after a moment, and pushes whoever comes too close", () => {
		let { animal, game } = before("porcupine");
		standNear(game, animal, 24);
		hold(game, {}, PORCUPINE.up + PORCUPINE.down + 0.2);
		expect(game.room.animal?.mood).toBe("bristling");
		expect(hold(game, towards(game, animal), 0.25)).toContain("mount-bumped");
		hold(game, {}, 0.3);
		expect(between(game.hero, animal)).toBeGreaterThan(PORCUPINE.touch);
	});
});

describe("which one a floor has", () => {
	test("some floors have one and some none, and one already found never comes again", () => {
		let counts = { hare: 0, armadillo: 0, none: 0 };
		for (let seed = 1; seed <= 12; seed++) {
			let progress = { ...readyProgress(), growth: growthAt(40) };
			progress.mounts = { ...noMounts(), found: ["capybara", "hare"] };
			let game = new Game(seed, progress);
			goDown(game);
			for (let floor of [6, 8, 11]) {
				game.travelTo(floor);
				let one = progress.mounts.waiting.find((animal) => animal.floor === floor);
				counts[(one?.kind ?? "none") as keyof typeof counts] += 1;
			}
		}
		expect(counts.hare).toBe(0);
		expect(counts.armadillo).toBeGreaterThan(5);
		expect(counts.none).toBeGreaterThan(10);
	});

	test("the second stratum has the lizard and the otter, and then whichever was left above", () => {
		let met = new Set<string>();
		let above = new Set<string>();
		for (let seed = 1; seed <= 12; seed++) {
			for (let [found, kinds] of [
				[["capybara"], met],
				[["capybara", "lizard", "otter"], above],
			] as const) {
				let progress = { ...readyProgress(), growth: growthAt(40) };
				progress.mounts = { ...noMounts(), found: [...found] };
				let game = new Game(seed, progress);
				goDown(game);
				game.travelTo(18);
				for (let { floor, kind } of progress.mounts.waiting) if (floor === 18) kinds.add(kind);
			}
		}
		expect([...met].sort()).toEqual(["lizard", "otter"]);
		expect([...above].sort()).toEqual(["armadillo", "hare"]);
	});

	test.each([
		[33, ["llama", "skunk"]],
		[48, ["beetle", "fox"]],
		[63, ["boar", "porcupine"]],
	] as const)("floor %i has the pair of its stratum", (floor, pair) => {
		let met = new Set<string>();
		for (let seed = 1; seed <= 30; seed++) {
			let progress = { ...readyProgress(), growth: growthAt(40) };
			progress.mounts = { ...noMounts(), found: ["capybara"] };
			let game = new Game(seed, progress);
			goDown(game);
			game.travelTo(floor);
			for (let one of progress.mounts.waiting) if (one.floor === floor) met.add(one.kind);
		}
		expect([...met].sort()).toEqual(pair);
	});

	test("the capybara comes first for whoever has none", () => {
		let game = startGame(3);
		goDown(game);
		game.travelTo(6);
		expect(game.progress.mounts.waiting.map(({ kind }) => kind)).toEqual(["capybara"]);
	});
});
