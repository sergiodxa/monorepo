/**
 * Growth played with the buttons of the game: the statue that offers missions and levels, the floors the
 * Guild keeps closed, the missions on their floor, and what the skills change in a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run, wound } from "../../test/foes";
import { goDown, readyProgress, startGame } from "../../test/game";
import { BEFORE_ITEMS } from "../../test/old-save";

import type { SkillId } from "./growth/skills";
import type { GrowthNews, UniqueSkill } from "./growth/types";
import type { FoeSpecies, GodId, Progress } from "./types";

import { EXPERIENCE, WOUNDS } from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { plainWeapon } from "./gear";
import { MISSION_SCORE, PREY } from "./growth/balance";
import { amountOf, featsOf } from "./growth/feats";
import { newGrowth } from "./growth/layers";
import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";
import { beltRoom } from "./trade";

/** A playthrough whose god is ready to offer the mission. */
function believer(god: GodId, deepest = 4): Progress {
	let progress = { ...readyProgress(), god, deepest, day: 1 };
	progress.attributes.strength = MISSION_SCORE;
	progress.growth.record.feats[god] = amountOf(god, featsOf(god)[0]!);
	return progress;
}

/** Prays at the statue at home, answering which events it told. */
function pray(game: Game): string[] {
	let statue = game.room.fixtures.find(({ kind }) => kind === "statue")!;
	Object.assign(game.hero, { x: statue.x, y: statue.y + 14 });
	game.step(NO_CONTROLS);
	game.takeEvents();
	game.step({ ...NO_CONTROLS, dodge: true });
	return game.takeEvents().map(({ kind }) => kind);
}

/** The news about growth among what has just happened. */
function newsOf(game: Game): GrowthNews["kind"][] {
	return game.takeEvents().flatMap(({ news }) => (news === undefined ? [] : [news.kind]));
}

/** A game on the floor of a mission already accepted. */
function onMission(god: GodId, floor = 4): Game {
	let progress = { ...readyProgress(), god, deepest: floor, visited: [floor] };
	progress.growth.mission = { state: "taken", tries: 0, god, floor };
	let game = new Game(11, progress);
	goDown(game);
	game.travelTo(floor);
	game.takeEvents();
	return game;
}

/** A fight whose character has some skills. */
function skilled(
	skills: ReadonlyArray<SkillId | UniqueSkill>,
	foes: ReadonlyArray<FoeSpecies> = ["skeleton"],
): Game {
	let game = createFight(foes, { awake: true });
	game.progress.growth.skills = skills.map((skill) => ({ skill, level: 2, deed: "secret" }));
	return game;
}

describe("the feat of Týr", () => {
	test.each([
		["hammer", 1],
		["cestus", 1],
		["long-sword", 0],
	] as const)("a blow dodged with a %s in hand adds %d", (weapon, count) => {
		let game = createFight(["skeleton"], { awake: true, god: "tyr" });
		if (weapon !== "long-sword") {
			game.progress.gear.left = null;
			game.progress.gear.right = plainWeapon("held", "steel", weapon);
		}
		game.step({ ...NO_CONTROLS, dodge: true, move: { x: 1, y: 0 } });
		game.step({ ...NO_CONTROLS, move: { x: 1, y: 0 } });
		let blow = { power: 10, direction: { x: -1, y: 0 } };
		expect(game.strikeHero(blow)).toBe("dodged");
		expect(game.strikeHero(blow)).toBe("dodged");
		expect(game.progress.growth.record.feats.tyr).toBe(count);
	});
});

describe("the statue", () => {
	test("offers the mission after writing, and the game waits for the answer", () => {
		let game = new Game(3, believer("tyr"));
		game.progress.pending.strength = 40;

		expect(pray(game)).toContain("prayed");
		expect(game.prayer?.step).toBe("written");
		let { x } = game.hero;
		game.step({ ...NO_CONTROLS, move: { x: 1, y: 0 } });
		expect(game.hero.x).toBe(x);

		game.answerPrayer(true);
		expect(game.prayer?.step).toBe("offer");
		game.answerPrayer(true);
		expect(game.prayer).toBeNull();
		expect(game.progress.growth.mission.state).toBe("taken");
	});

	test("gives the new level after the mission, with a skill and the town's respect", () => {
		let progress = believer("tyr");
		progress.growth.mission = { state: "won", tries: 0, god: "tyr" };
		progress.growth.record.deeds.melee = 100;
		let { reputation } = progress;
		let game = new Game(3, progress);

		expect(pray(game)).toContain("heard");
		while (game.prayer !== null) game.answerPrayer(true);

		expect(game.progress.growth.layers).toHaveLength(1);
		expect(game.progress.growth.skills).toHaveLength(1);
		expect(game.progress.reputation).toBeGreaterThan(reputation);
		expect(game.hero.stamina).toBe(game.effects.stamina);
	});

	test("has nothing to say to who learned nothing", () => {
		let game = new Game(3, { ...readyProgress(), day: 1 });

		expect(pray(game)).toContain("unmoved");
		expect(game.prayer).toBeNull();
	});
});

describe("the Guild's gate", () => {
	test("opens once for each time the character steps on the closed stairs", () => {
		let game = new Game(3, { ...readyProgress(), deepest: 15 });
		game.travelTo(15);
		let floor = game.rooms.findIndex(({ fixtures }) =>
			fixtures.some(({ kind }) => kind === "stairs-down"),
		);
		game.current = floor;
		game.room.foes = [];
		let stairs = game.room.fixtures.find(({ kind }) => kind === "stairs-down")!;
		let away = { x: stairs.x, y: stairs.y + 30 };
		let stepOn = (): void => {
			Object.assign(game.hero, away);
			run(game, 0.1);
			Object.assign(game.hero, { x: stairs.x, y: stairs.y });
			run(game, 0.1);
		};
		stepOn();
		expect(game.gate).not.toBeNull();

		game.closeGate();
		run(game, 0.5);
		expect(game.gate).toBeNull();

		stepOn();
		expect(game.gate).not.toBeNull();
	});

	/** Takes the stairs down from a floor. */
	function descend(progress: Progress, floor: number): Game {
		let game = new Game(5, { ...progress, deepest: floor });
		goDown(game);
		game.travelTo(floor);
		let room = game.rooms.find(({ fixtures }) =>
			fixtures.some(({ kind }) => kind === "stairs-down"),
		)!;
		for (let { foes } of game.rooms) foes.splice(0);
		game.current = room.id;
		let stairs = room.fixtures.find(({ kind }) => kind === "stairs-down")!;
		Object.assign(game.hero, { x: stairs.x, y: stairs.y + 14 });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });
		return game;
	}

	test("keeps the second stratum closed to the first level", () => {
		let game = descend(readyProgress(), 15);

		expect(game.floor).toBe(15);
		expect(game.gate).toEqual({ kind: "level", floor: 16, level: 2 });
		game.closeGate();
		expect(game.isPaused).toBe(false);
	});

	test("opens it to the second level", () => {
		let progress = readyProgress();
		progress.growth.layers.push({ ...progress.attributes });
		let game = descend(progress, 15);

		expect(game.gate).toBeNull();
		expect(game.floor).toBe(16);
	});
});

describe("a mission", () => {
	test("waits on its floor alone, and beating the champion wins it", () => {
		let game = onMission("tyr");
		let room = game.rooms.find(({ foes }) => foes.some(({ isMission }) => isMission))!;
		expect(room.foes).toHaveLength(1);

		game.current = room.id;
		let [champion] = room.foes;
		for (let i = 0; i < 9 && room.foes.length > 0; i++) wound(game, champion!);

		expect(newsOf(game)).toEqual(expect.arrayContaining(["mission-began", "mission-won"]));
		expect(game.progress.growth.mission.state).toBe("won");
	});

	test("the prey leaves tracks, gets away when it is awake for long, and hides elsewhere", () => {
		let game = onMission("neith");
		expect(game.tracks[0]?.room).toBe(0);
		let den = game.rooms.find(({ foes }) => foes.some(({ isMission }) => isMission))!;
		let prey = den.foes[0]!;
		game.current = den.id;
		Object.assign(game.hero, { x: 160, y: 170 });
		game.alert();

		for (let time = 0; time <= PREY.patience + 0.1; time += 1 / 60) {
			prey.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
			game.step(NO_CONTROLS);
		}

		expect(newsOf(game)).toContain("prey-moved");
		expect(den.foes).not.toContain(prey);
		let next = game.rooms.filter(({ foes }) => foes.some(({ isMission }) => isMission));
		expect(next).toHaveLength(1);
		expect(next[0]).not.toBe(den);
	});

	test("the ordeal is lost with the first blow of a weapon, and its foes stay as plain ones", () => {
		let game = onMission("kagutsuchi");
		let room = game.rooms.find(({ foes }) => foes.some(({ isMission }) => isMission))!;
		expect(room.foes).toHaveLength(4);
		game.current = room.id;
		game.strikeFoe(room.foes[0]!, { power: 0.01, direction: { x: 0, y: -1 } });

		expect(newsOf(game)).toContain("mission-lost");
		expect(room.foes.some(({ isMission }) => isMission)).toBe(false);
	});
});

describe("the skills", () => {
	test("Last Flame keeps the character standing once in a trip", () => {
		let game = skilled(["last-flame"]);
		game.hero.wounds = WOUNDS - 1;
		game.progress.gear.body = null;
		let hit = { power: 1e6, direction: { x: 0, y: 1 } };

		game.strikeHero(hit);
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("saved");
		expect(game.hero.wounds).toBe(WOUNDS - 1);

		run(game, 2, { until: () => game.strikeHero(hit) === "wounded" });
		expect(game.hero.action.kind).toBe("fallen");
	});

	test("Void Step leaves open whoever the character rolls through", () => {
		let game = skilled(["void-step"]);
		let foe = firstFoe(game);
		Object.assign(game.hero, { x: foe.x, y: foe.y + 20 });
		game.step({ ...NO_CONTROLS, move: { x: 0, y: -1 }, dodge: true });
		run(game, 0.1, { controls: { move: { x: 0, y: -1 } } });

		expect(foe.action.kind).toBe("stagger");
	});

	test("Quick Hands ends a blow sooner", () => {
		let steps = [[], ["quick-hands"]].map((skills) => {
			let game = skilled(skills as SkillId[], []);
			game.step({ ...NO_CONTROLS, right: true });
			let count = 0;
			for (; game.hero.action.kind === "swing" && count < 200; count++) game.step(NO_CONTROLS);
			return count;
		});

		expect(steps[1]).toBeLessThan(steps[0]!);
	});

	test("Giant Slayer hits strong foes harder", () => {
		let left = [[], ["giant-slayer"]].map((skills) => {
			let game = skilled(skills as SkillId[]);
			let foe = firstFoe(game);
			foe.strong = true;
			foe.stamina = 0;
			game.strikeFoe(foe, { power: 0.3, direction: { x: 0, y: -1 } });
			return foe.armor.condition + foe.life;
		});

		expect(left[1]).toBeLessThan(left[0]!);
	});

	test("Spare Loop makes room for one more potion in the belt", () => {
		let progress = readyProgress();
		let room = beltRoom(progress, "potion");
		progress.growth.skills = [{ skill: "spare-loop", level: 2, deed: "fought" }];

		expect(beltRoom(progress, "potion")).toBe(room + 1);
	});
});

test("all experience goes through one factor", () => {
	let game = startGame(1);
	let { share } = EXPERIENCE;
	try {
		EXPERIENCE.share = 1;
		game.train("strength", 10);
		EXPERIENCE.share = 0.5;
		game.train("magic", 10);
	} finally {
		EXPERIENCE.share = share;
	}

	expect(game.progress.pending).toMatchObject({ strength: 10, magic: 5 });
});

test("a save from before growth starts at the first level, and a kept one reads back", async () => {
	let read = await readSave(BEFORE_ITEMS);
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress.growth).toMatchObject({ layers: [], skills: [] });

	let progress = {
		...readyProgress(),
		growth: { ...newGrowth(), layers: [readyProgress().attributes] },
	};
	progress.growth.skills = [{ skill: "oath", level: 2, deed: "secret" }];
	let stored = JSON.stringify({ version: SAVE_VERSION, seed: 9, look: DEFAULT_LOOK, progress });
	let again = await readSave(stored);
	expect(isSuccess(again) && again.data.progress.growth).toEqual(progress.growth);
});
