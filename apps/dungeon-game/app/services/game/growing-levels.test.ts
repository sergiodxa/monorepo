/**
 * The whole way to a new level, for each god: the statue offers the mission, the character goes down to
 * its floor, does what the god asks, walks home, and rises at the statue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { wound } from "../../test/foes";
import { goDown, goHome } from "../../test/game";

import type { GrowthNews } from "./growth/types";
import type { Foe, GodId } from "./types";

import { Game, newProgress, NO_CONTROLS } from "./engine";
import { FEATS, MISSION_SCORE } from "./growth/balance";
import { gateAt } from "./growth/prayer";
import { hurt } from "./strikes";
import { GODS } from "./types";

/** The deepest floor reached before the mission, which is where it waits. */
const FLOOR = 4;

/** How the god of each mission wants its foes beaten. */
const BLOWS: Readonly<Record<GodId, (game: Game, foe: Foe) => void>> = {
	tyr: wound,
	neith: wound,
	kagutsuchi: (game, foe) =>
		hurt(game, foe, { power: 1e9, direction: { x: 0, y: -1 } }, 0, { harm: "spell" }),
};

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
	let progress = { ...newProgress(), god, day: 1, deepest: FLOOR, visited: [1, FLOOR] };
	progress.attributes.strength = MISSION_SCORE - 1;
	progress.pending.strength = 30;
	progress.growth.record.feats[god] = FEATS[god];
	progress.growth.record.deeds.melee = 100;
	return new Game(seed, progress);
}

/** Goes down to the mission's floor and stands in the room where its foes wait. */
function findMission(game: Game): Foe[] {
	goDown(game);
	game.travelTo(FLOOR);
	let den = game.rooms.find(({ foes }) => foes.some(({ isMission }) => isMission))!;
	game.current = den.id;
	return den.foes.filter(({ isMission }) => isMission);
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

		let foes = findMission(game);
		for (let foe of foes) {
			for (let blow = 0; blow < 20 && game.room.foes.includes(foe); blow++) BLOWS[god](game, foe);
		}
		expect(newsOf(game)).toEqual(expect.arrayContaining(["mission-began", "mission-won"]));

		walkHome(game);
		expect(pray(game)).toEqual(expect.arrayContaining(["ask", "risen", "skill"]));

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
		game.alert();
		expect(newsOf(game)).toContain("mission-began");

		game.current = 0;
		walkHome(game);
		expect(newsOf(game)).toContain("mission-lost");
		expect(pray(game)).toContain("offer");
		expect(game.progress.growth.mission.state).toBe("taken");
		expect(findMission(game).length).toBeGreaterThan(0);
	});
});
