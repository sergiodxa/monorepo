/**
 * The one who went before as a companion: when their paper is on the board and where they are meanwhile, how
 * they fight with the weapon of each god, what they say where only they have been, and what a save keeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { GameEvent, GodId, Progress } from "../types";

import { createFight, firstFoe } from "../../../test/foes";
import { goDown, readyProgress } from "../../../test/game";
import { BEFORE_LIBRARY } from "../../../test/old-save";
import { FIXED_STEP, STANDINGS } from "../balance";
import { Game, NO_CONTROLS } from "../engine";
import { mindOf } from "../foes/mind";
import { GUILDMATES } from "../guildmates/cast";
import { calendarOf, whereabouts } from "../guildmates/whereabouts";
import { readSave } from "../save";
import { GODS } from "../types";
import { beatGuardian, meetGuardian } from "../world/story";

import type { CompanionId } from "./cast";

import { BOARD, LIVES, OPENING, SIGNATURE } from "./balance";
import { namesToday } from "./board";
import { companionsOf } from "./company";
import { carryHome } from "./contract";
import { DUEL } from "./forerunner";
import { dismiss, hire, offersToday, priceOf } from "./hiring";
import { createCompanion } from "./mate";
import { noCompany } from "./state";

/** A playthrough that has reached floor 75, with the one who went before beaten or still at the door. */
function progressAfter(isBeaten: boolean, god: GodId | null = null): Progress {
	let ready = readyProgress();
	let met = meetGuardian(ready.world);
	let world = isBeaten ? beatGuardian(met, 80).world : met;
	let reputation = STANDINGS.good;
	return { ...ready, day: 90, deepest: 75, reputation, coins: 1_000_000, god, world };
}

/** The game in the streets, or in the Guild. */
function inTown(progress = progressAfter(true), building: "guild" | null = null): Game {
	let game = new Game(7, progress);
	game.current = 0;
	use(
		game,
		game.room.fixtures.find(({ kind }) => kind === "door")!,
		-8,
	);
	if (building !== null) {
		use(
			game,
			game.room.fixtures.find((one) => one.building === building)!,
			11,
		);
		expect(game.building).toBe(building);
	}
	return game;
}

/** Leaves the Guild for the streets. */
function leave(game: Game): void {
	use(
		game,
		game.room.fixtures.find(({ kind }) => kind === "door")!,
		-8,
	);
	expect(game.place).toBe("town");
}

/** Uses something with nobody around it. */
function use(game: Game, at: { x: number; y: number }, below: number): void {
	game.people = [];
	Object.assign(game.hero, { x: at.x, y: at.y + below });
	for (let dodge of [false, true, false]) game.step({ ...NO_CONTROLS, dodge });
}

/** Whether they stand in their place of the square. */
function isInSquare(game: Game): boolean {
	return game.services.some(({ kind }) => kind === "guardian");
}

/** A trip that begins with them beside the character. */
function onTrip(): Game {
	let progress = progressAfter(true);
	progress.company = { ...noCompany(), hired: [{ who: "noa", paid: 0, day: 90 }] };
	let game = new Game(7, progress);
	goDown(game);
	return game;
}

/** Fights beside them for some seconds against a foe that holds its ground, with every event. */
function duel(
	god: GodId | null,
	seconds: number,
	until: (game: Game) => boolean = () => false,
	who: CompanionId = "noa",
) {
	let game = createFight([{ species: "skeleton", at: { x: 160, y: 100 } }], { floor: 5 });
	game.progress.god = god;
	game.progress.company = { ...noCompany(), hired: [{ who, paid: 0, day: 1 }] };
	let ally = createCompanion(who, { x: 180, y: 160 }, "test", god);
	game.allies.push(ally);
	let foe = firstFoe(game);
	foe.life = 1000;
	foe.armor.condition = 0;
	foe.action = { kind: "stagger", time: 0, length: 600, push: { x: 0, y: 0 } };
	let events: (GameEvent & { time: number })[] = [];
	for (let time = 0; time < seconds && !until(game); time += FIXED_STEP) {
		game.struckIn = game.room;
		game.leftAlone = 0;
		game.quiet = 0;
		game.unready = 0;
		game.step(NO_CONTROLS);
		events.push(...game.takeEvents().map((event) => ({ ...event, time })));
	}
	return { ally, events, foe, game };
}

describe("the board", () => {
	test("has their paper every day once they are home, and never before", () => {
		for (let day = 81; day < 140; day++) {
			let before = namesToday(9, { ...progressAfter(false), day });
			let after = namesToday(9, { ...progressAfter(true), day });
			expect(before).not.toContain("noa");
			expect(before.length).toBeLessThanOrEqual(BOARD.most);
			expect(after).toEqual([...before, "noa"]);
		}
	});

	test("asks what anybody of the same trust does, and tells the god of the character", () => {
		let progress = progressAfter(true, "skadi");
		let offer = offersToday({ seed: 7, progress }).find(({ who }) => who === "noa")!;
		expect(offer).toMatchObject({ way: "duel", god: "skadi", weapon: "long-sword", trust: 0 });
		expect(offer.price).toBe(priceOf(progress, "adventurer-1"));
		expect(offer.price).toBeGreaterThan(0);
	});

	test("leaves the square empty from the contract on, and lets the others where they were", () => {
		let game = inTown();
		expect(isInSquare(game)).toBe(true);
		game = inTown(progressAfter(true), "guild");
		let before = whereabouts(calendarOf(game.seed, game.progress));
		expect(hire(game, "noa")).toBeNull();
		expect(whereabouts(calendarOf(game.seed, game.progress))).toEqual(before);
		leave(game);
		expect(isInSquare(game)).toBe(false);
		expect(game.people.filter(({ id }) => id === "noa")).toHaveLength(1);
	});

	test("puts them back in the square when they are let go", () => {
		let game = inTown(progressAfter(true), "guild");
		let { coins } = game.progress;
		hire(game, "noa");
		expect(dismiss(game, "noa")).toBe(true);
		expect(game.progress.coins).toBe(coins);
		leave(game);
		expect(isInSquare(game)).toBe(true);
		expect(game.people.some(({ id }) => id === "noa")).toBe(false);
	});
});

describe("the fight", () => {
	test.each(GODS)("with the weapon of %s hurts a foe and leaves it open", (god) => {
		let { ally, events, foe } = duel(god, 16, ({ room }) => mindOf(room.foes[0]!).opened !== null);
		expect(foe.life).toBeLessThan(1000);
		let slam = events.find(({ kind }) => kind === "ally-slam");
		expect(slam).toMatchObject({ who: "noa", radius: DUEL.signature.around });
		expect(mindOf(foe).opened).toMatchObject({ by: "noa", left: OPENING.lasts[0] });
		expect(ally.mate.waits).toBeGreaterThan(SIGNATURE.waits.from - 1);
	});

	test("lands its hits in threes, with a whole rest after the third", () => {
		let { events } = duel("tyr", 30);
		let hits = events.filter(({ kind }) => kind === "ally-swing" || kind === "companion-signal");
		let gaps: number[] = [];
		for (let [index, { kind, time }] of hits.entries()) {
			let next = hits[index + 1];
			if (kind === "ally-swing" && next?.kind === "ally-swing") gaps.push(next.time - time);
		}
		expect(gaps.some((gap) => gap > DUEL.rest)).toBe(true);
		expect(gaps.filter((gap) => gap < DUEL.rest).length).toBeGreaterThan(gaps.length / 2);
	});
});

describe("the strength", () => {
	/** The life a foe that holds its ground loses to somebody alone. */
	let dealtBy = (who: CompanionId, god: GodId | null = null) =>
		1000 - duel(god, 60, () => false, who).foe.life;

	test("is within the one of the adventurers, whichever god they fight for", () => {
		let guild = GUILDMATES.map((who) => dealtBy(who)).sort((one, other) => one - other);
		let own = GODS.map((god) => dealtBy("noa", god));
		expect(Math.max(...own)).toBeLessThanOrEqual(guild.at(-1)!);
		expect(Math.min(...own)).toBeGreaterThanOrEqual(guild[0]!);
		expect(DUEL.life).toBeLessThan(LIVES.guard);
	});
});

describe("a trip", () => {
	test("reaches the last door with words of their own, and only with them", () => {
		let game = onTrip();
		game.takeEvents();
		game.travelTo(75);
		expect(game.voices.now).toMatchObject({ who: "noa", moment: "door" });
		let without = new Game(7, progressAfter(true));
		goDown(without);
		without.travelTo(75);
		expect(without.voices.now).toBeNull();
	});

	test("has them speak in a place without foes once the last words are gone", () => {
		let game = onTrip();
		game.travelTo(4);
		game.voices.quiet = Infinity;
		game.travelTo(5);
		expect(game.voices.now).toMatchObject({ who: "noa", moment: "camp" });
	});

	test("ends with a rest for whoever is carried home, who still stands in the square", () => {
		let game = onTrip();
		carryHome(game, "noa", game.hero);
		let { day } = game.progress;
		expect(game.progress.company.resting).toMatchObject([{ who: "noa", until: day + BOARD.rests }]);
		expect(namesToday(7, game.progress)).not.toContain("noa");
		expect(namesToday(7, { ...game.progress, day: day + BOARD.rests })).toContain("noa");
		expect(isInSquare(inTown(game.progress))).toBe(true);
	});
});

describe("the save", () => {
	test("from before with them already home has their paper at once", async () => {
		let old = JSON.parse(BEFORE_LIBRARY) as { progress: Record<string, unknown> };
		let { company: _, ...progress } = { ...progressAfter(true) } as Record<string, unknown>;
		let read = await readSave(
			JSON.stringify({ ...old, progress: { ...old.progress, ...progress } }),
		);
		if (!isSuccess(read)) throw read.error;
		expect(read.data.progress.company).toEqual(noCompany());
		expect(namesToday(7, read.data.progress)).toContain("noa");
	});

	test("keeps them on a trip as they were", async () => {
		let game = onTrip();
		companionsOf(game)[0]!.life = 0.4;
		let old = JSON.parse(BEFORE_LIBRARY) as object;
		let written = { ...old, progress: game.progress, trip: game.describeTrip() };
		let read = await readSave(JSON.stringify(written));
		if (!isSuccess(read)) throw read.error;
		let next = new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
		expect(companionsOf(next)).toMatchObject([{ life: 0.4, mate: { who: "noa" } }]);
	});
});
