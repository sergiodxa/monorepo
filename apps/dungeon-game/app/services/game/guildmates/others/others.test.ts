/**
 * The other adventurers who go down: how often one is met and where they never are, what they leave, the fights they
 * are in, and the three ways home for whoever is hurt, with what each one pays and what happens when it goes wrong.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Foe, Progress } from "../../types";

import { goDown, growthAt, readyProgress } from "../../../../test/game";
import { meetHere } from "../../../../test/others";
import { hitWithCompanion } from "../../companions/blows";
import { isResting } from "../../companions/board";
import { companionsOf } from "../../companions/company";
import { escortedOf } from "../../companions/escorts";
import { kneel } from "../../companions/kneeling";
import { noCompany, tripsWith } from "../../companions/state";
import { rescueFee, tripHomePrice } from "../../economy/travel";
import { Game, NO_CONTROLS } from "../../engine";
import { furnishFloor } from "../../floors";
import { mindOf } from "../../foes/mind";
import { isBeaten } from "../../foes/state";
import { DEFAULT_LOOK } from "../../look";
import { readSave, SAVE_VERSION } from "../../save";
import { hurt, suffer } from "../../strikes";

import { isMet, meetFighter } from "./fighting";
import { heardOn, hearRemembered, payFor, rememberedBy } from "./meeting";
import { placeOthers, plan } from "./placing";
import { noOthers, othersBelow } from "./state";

/** A playthrough some floors deep. */
function deep(deepest = 9, day = 6): Progress {
	return { ...readyProgress(), day, deepest, growth: growthAt(5), company: noCompany() };
}

/** A game on a floor of the dungeon. */
function onFloor(floor: number, seed = 7): Game {
	let game = new Game(seed, deep());
	goDown(game);
	if (floor > 1) game.travelTo(floor);
	expect(game.floor).toBe(floor);
	game.progress.guildmates.others = noOthers();
	return game;
}

/** Presses the button that uses what is near, once. */
function use(game: Game): void {
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
}

/** Lets some seconds go by with the character out of harm's way. */
function wait(game: Game, seconds: number, until: () => boolean = () => false): void {
	for (let i = 0; i < seconds * 60 && !until(); i++) {
		game.hero.safe = 9;
		game.step(NO_CONTROLS);
	}
}

/** A game with somebody hurt already walking beside the character. */
function walking(floor: number): Game {
	let game = onFloor(floor);
	meetHere(game, "hurt");
	use(game);
	expect(game.encounter).toMatchObject({ kind: "hurt", canCome: true });
	game.answerEncounter("accept");
	return game;
}

describe("how often", () => {
	test("a floor has one now and then, never two, and never where there is another story", () => {
		let found = { trace: 0, fight: 0, hurt: 0 };
		let floors = 0;
		for (let seed = 1; seed <= 24; seed++) {
			for (let floor = 1; floor <= 14; floor++) {
				let progress = deep(14);
				let rooms = furnishFloor(seed, progress, floor);
				placeOthers(seed, progress, { floor, rooms });
				floors++;
				let { sightings } = progress.guildmates.others;
				expect(sightings.length).toBeLessThanOrEqual(1);
				let [one] = sightings;
				if (one === undefined) continue;
				found[one.kind]++;
				expect(floor % 5).not.toBe(0);
				expect(one.room).not.toBe(0);
				expect(["quiet", "combat", "hazard", "nest"]).toContain(rooms[one.room]!.world?.kind);
				if (one.kind === "hurt") expect(rooms[one.room]!.foes).toHaveLength(0);
			}
		}
		for (let kind of ["trace", "fight", "hurt"] as const) {
			expect(found[kind] / floors).toBeGreaterThan(0.01);
			expect(found[kind] / floors).toBeLessThan(0.16);
		}
	}, 30_000);

	test("a floor keeps what it had that day, and whoever is below is not at the Guild", () => {
		for (let seed = 1; seed <= 200; seed++) {
			let progress = deep(9);
			let rooms = furnishFloor(seed, progress, 4);
			placeOthers(seed, progress, { floor: 4, rooms });
			let [one] = progress.guildmates.others.sightings;
			if (one === undefined || one.kind === "trace") continue;
			let before = structuredClone(progress.guildmates.others);
			placeOthers(seed, progress, { floor: 4, rooms });
			expect(progress.guildmates.others).toEqual(before);
			expect(othersBelow(progress)).toEqual([one.who]);
			let game = new Game(seed, progress);
			game.travelTo(0);
			expect(game.people.map(({ id }) => id)).not.toContain(one.who);
			return;
		}
		expect.unreachable();
	});

	test("after somebody hurt, some days go by before the next one", () => {
		for (let seed = 1; seed <= 300; seed++) {
			let progress = deep(9);
			progress.guildmates.others.last = { trace: 6, fight: 6, hurt: 5 };
			placeOthers(seed, progress, { floor: 4, rooms: furnishFloor(seed, progress, 4) });
			expect(progress.guildmates.others.sightings).toEqual([]);
		}
	}, 60_000);
});

describe("what somebody left", () => {
	test("a note is signed, and whoever wrote it talks about it once in town", () => {
		let game = onFloor(3);
		let { who } = meetHere(game, "trace", { trace: "note" });
		use(game);
		expect(game.encounter).toEqual({ kind: "trace", who, trace: "note", isKnown: true });
		game.answerEncounter("close");
		expect(game.encounter).toBeNull();
		expect(rememberedBy(game.progress, who)).toBe("note");
		hearRemembered(game.progress, who);
		use(game);
		expect(rememberedBy(game.progress, who)).toBeNull();
	});

	test("a cold fire only tells whose it was to somebody who knows them", () => {
		let game = onFloor(3);
		let { who } = meetHere(game, "trace", { trace: "fire" });
		use(game);
		expect(game.encounter).toMatchObject({ isKnown: false });
		game.answerEncounter("close");
		game.progress.guildmates.others.met = [who];
		use(game);
		expect(game.encounter).toMatchObject({ isKnown: true });
	});
});

describe("somebody in a fight", () => {
	test("is at it when the character comes in, and wins or falls back without any help", () => {
		let game = onFloor(3);
		let { who } = meetHere(game, "fight");
		expect(heardOn(game)).toBe("fight");
		expect(companionsOf(game)).toEqual([]);
		let ally = game.allies.find(({ mate }) => mate?.who === who)!;
		expect(ally).toBeDefined();
		expect(game.room.foes.every((foe) => foe.action.kind === "hunt")).toBe(true);
		game.hero.x = 40;
		game.hero.safe = Infinity;
		wait(game, 150, () => !game.allies.includes(ally));
		expect(game.allies).not.toContain(ally);
		expect(heardOn(game)).toBeNull();
		expect(rememberedBy(game.progress, who)).toBeNull();
	});

	test("thanks whoever fought beside them, and does not forget it", () => {
		let game = onFloor(3);
		let { who } = meetHere(game, "fight");
		game.struckIn = game.room;
		for (let foe of game.room.foes) foe.life = 0.01;
		wait(game, 40, () => rememberedBy(game.progress, who) !== null);
		expect(rememberedBy(game.progress, who)).toBe("fight");
		expect(tripsWith(game.progress, who)).toBe(1);
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("other-thanked");
		wait(game, 6);
		expect(game.allies).toEqual([]);
	});

	test("keeps what they bring down, and pays the character only for what the character does", () => {
		let fall = (land: (game: Game, foe: Foe) => void): Game => {
			let game = onFloor(3);
			meetHere(game, "fight");
			game.room.crystals = [];
			game.room.foes = game.room.foes.slice(0, 1);
			let [foe] = game.room.foes as [Foe];
			expect(foe).toMatchObject({ life: expect.any(Number) });
			for (let mark of [foe.traits, foe.request, foe.rival, foe.veteran]) {
				expect(mark).toBeUndefined();
			}
			foe.life = 0.001;
			land(game, foe);
			expect(game.room.foes).not.toContain(foe);
			return game;
		};
		let paid = (game: Game) => {
			let { guildmates, ...rest } = game.progress;
			return structuredClone({ ...rest, saved: guildmates.others.saved });
		};
		let still = onFloor(3);
		meetHere(still, "fight");
		let before = paid(still);

		let theirs = fall((game, foe) => {
			hitWithCompanion(game, game.allies.find(isMet)!, foe, {
				direction: { x: 1, y: 0 },
				isOpener: true,
			});
		});
		expect(theirs.room.crystals).toEqual([]);
		expect(paid(theirs)).toEqual(before);

		let ailed = fall((game, foe) => {
			foe.burning = 3;
			foe.life = 1e-6;
			Object.assign(mindOf(foe), { isAiledByMate: true, isAiledByOther: true });
			suffer(game, foe);
		});
		expect(ailed.room.crystals).toEqual([]);
		expect(paid(ailed)).toEqual(before);

		let own = fall((game, foe) => {
			hurt(game, foe, { power: 9, direction: { x: 1, y: 0 } }, 0, { harm: "melee" });
		});
		expect(own.room.crystals).toHaveLength(1);
		expect(paid(own)).not.toEqual(before);
	});

	test("is never placed in a room where somebody stands out", () => {
		let { floor, progress, rooms, seed } = onFloor(3);
		let room = plan(seed, progress, "fight", { floor, rooms })!.room;
		rooms.find(({ id }) => id === room)!.foes[0]!.traits = [];
		expect(plan(seed, progress, "fight", { floor, rooms })?.room).not.toBe(room);
	});

	test("had already left when somebody who stands out holds the room", () => {
		let game = onFloor(3);
		meetHere(game, "fight", { stage: "over" });
		let [foe] = game.room.foes as [Foe];
		game.progress.guildmates.others.sightings[0]!.stage = "waiting";
		foe.traits = [];
		meetFighter(game);
		expect(game.allies).toEqual([]);
		expect(heardOn(game)).toBeNull();
	});

	test("stays behind when the character goes on", () => {
		let game = onFloor(3);
		let { who } = meetHere(game, "fight");
		let { reputation } = game.progress;
		game.travelTo(4);
		expect(game.allies).toEqual([]);
		game.travelTo(0);
		expect(othersBelow(game.progress)).toEqual([]);
		expect(rememberedBy(game.progress, who)).toBeNull();
		expect(game.progress.reputation).toBe(reputation);
	});
});

describe("somebody hurt", () => {
	test("keeps waiting when the character says no", () => {
		let game = onFloor(3);
		meetHere(game, "hurt");
		use(game);
		game.answerEncounter("close");
		expect(escortedOf(game)).toBeNull();
		use(game);
		expect(game.encounter).toMatchObject({ kind: "hurt" });
	});

	/** What the coins and the town look like once home, by whichever way. */
	function expectHome(game: Game, before: number, pay: number): void {
		let { progress } = game;
		let { others } = progress.guildmates;
		let [{ who }] = others.sightings as [(typeof others.sightings)[number]];
		expect(game.floor).toBe(0);
		expect(progress.coins).toBe(before + pay);
		expect(game.encounter).toEqual({ kind: "home", who, pay });
		expect(others.saved).toBe(1);
		expect(progress.inn).toBe(1);
		expect(progress.neighborhood.helped).toContainEqual({ who, day: progress.day });
		expect(isResting(progress, who)).toBe(true);
		expect(rememberedBy(progress, who)).toBe("home");
		expect(escortedOf(game)).toBeNull();
	}

	test("comes home by climbing floor by floor", () => {
		let game = walking(3);
		let { coins } = game.progress;
		for (let floor = 3; floor >= 1; floor--) {
			let up = game.rooms.findIndex(({ fixtures }) =>
				fixtures.some(({ kind }) => kind === "stairs-up"),
			);
			game.current = up;
			game.people = [];
			let stairs = game.room.fixtures.find(({ kind }) => kind === "stairs-up")!;
			game.room.foes = [];
			Object.assign(game.hero, { x: stairs.x - 30, y: stairs.y });
			game.step(NO_CONTROLS);
			expect(escortedOf(game)).not.toBeNull();
			for (let i = 0; i < 240 && game.floor === floor; i++) {
				game.step({ ...NO_CONTROLS, move: { x: 1, y: 0 } });
			}
			expect(game.floor).toBe(floor - 1);
		}
		expectHome(game, coins, rescueFee(3));
	});

	test("comes home with a return stone", () => {
		let game = walking(3);
		let { coins } = game.progress;
		game.recall();
		expectHome(game, coins, rescueFee(3));
	});

	test("comes home with the trip a city sells, which still leaves something", () => {
		for (let found of [2, 4, 7, 12, 14, 18, 33, 49, 71, 74]) {
			let next = Math.ceil(found / 5) * 5;
			let fare = tripHomePrice(deep(74), next);
			expect(payFor({ floor: found }, next)).toBeGreaterThan(fare);
		}
		let game = walking(4);
		game.travelTo(5);
		game.encounter = null;
		expect(escortedOf(game)).not.toBeNull();
		let room = game.rooms.find(({ world }) =>
			world?.fixtures.some(({ kind }) => kind === "carrier"),
		)!;
		let carrier = room.world!.fixtures.find(({ kind }) => kind === "carrier")!;
		game.current = room.id;
		game.people = [];
		Object.assign(game.hero, { x: carrier.x, y: carrier.y + 12 });
		game.progress.coins = 900;
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });
		expect(game.encounter).toMatchObject({ kind: "trips" });
		game.answerEncounter({ to: 0 });
		expectHome(game, 900 - tripHomePrice(game.progress, 5), rescueFee(5));
	});

	test("is carried home by the Guild when hurt again, or when the character falls, and nobody pays", () => {
		let game = walking(3);
		let { coins, reputation } = game.progress;
		let ally = escortedOf(game)!;
		let { who } = ally.mate;
		kneel(game, ally);
		wait(game, 60, () => escortedOf(game) === null);
		expect(isResting(game.progress, who as "adventurer-1")).toBe(true);
		expect(othersBelow(game.progress)).toEqual([]);
		game.travelTo(0);
		expect(game.encounter).toBeNull();
		expect(game.progress.coins).toBe(coins);
		expect(game.progress.reputation).toBe(reputation);

		let fallen = walking(3);
		fallen.hero.action = { kind: "fallen", time: 0 } as typeof fallen.hero.action;
		fallen.rescue();
		expect(fallen.encounter).toBeNull();
		expect(fallen.progress.guildmates.others.saved).toBe(0);
		expect(fallen.progress.inn).toBe(0);
		expect(othersBelow(fallen.progress)).toEqual([]);
	});

	test("never fights", () => {
		let game = walking(3);
		let fight = game.rooms.find(({ foes, id }) => id !== 0 && foes.length > 1)!;
		game.current = fight.id;
		let ally = escortedOf(game)!;
		Object.assign(ally, { x: game.hero.x, y: game.hero.y });
		wait(game, 5);
		expect(game.room.foes.some(isBeaten)).toBe(false);
	});
});

describe("the save", () => {
	let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, trip: null };

	test("from before them reads as nobody met", async () => {
		let progress = structuredClone(readyProgress()) as unknown as {
			guildmates: { others?: unknown };
		};
		delete progress.guildmates.others;
		let read = await readSave(JSON.stringify({ ...save, progress }));
		expect(isSuccess(read) && read.data.progress.guildmates.others).toEqual(noOthers());
	});

	test("keeps whoever is on the way home beside the character", async () => {
		let game = walking(3);
		let trip = game.describeTrip();
		let text = JSON.stringify({ ...save, seed: 7, progress: game.progress, trip });
		let read = await readSave(text);
		if (!isSuccess(read)) return expect.unreachable();
		let again = new Game(7, read.data.progress, { trip: read.data.trip });
		expect(again.floor).toBe(3);
		expect(escortedOf(again)?.mate.who).toBe(escortedOf(game)!.mate.who);
		let { coins } = again.progress;
		again.recall();
		expect(again.progress.coins).toBeGreaterThan(coins);
	});

	test("without its trip has the Guild bring them home", () => {
		let { progress } = walking(3);
		let again = new Game(7, progress);
		expect(othersBelow(again.progress)).toEqual([]);
		expect(again.progress.guildmates.others.saved).toBe(0);
	});
});
