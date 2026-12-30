/**
 * The bestiary played through the engine: what meeting and beating a foe writes, how fast a kind is known,
 * who is remembered by name, and what an older save proves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Foe, FoeSpecies, Progress } from "../types";

import { createFight, run } from "../../../test/foes";
import { readyProgress, startGame } from "../../../test/game";
import { BEFORE_STYLES } from "../../../test/old-save";
import { NO_CONTROLS } from "../engine";
import { takeJob } from "../jobs";
import { DEFAULT_LOOK } from "../look";
import { fall } from "../pack";
import { nothing } from "../rivals/state";
import { readSave, SAVE_VERSION } from "../save";
import { hurt } from "../strikes";
import { bossRuleOf } from "../world/dungeon";

import { BESTIARY } from "./balance";
import { homeOf, insightOn, natureKnown, rarityOf, spotsOf } from "./lore";
import { winsOf } from "./notes";
import { bestiaryFrom } from "./older";
import { addFalls, meetSpecies, newBestiary, noteFallen, pageOf, withFloor } from "./state";

/** Sets a foe on fire with a breath left, so the next steps are what takes it down. */
function burnDown(foe: Foe): void {
	foe.life = 0.01;
	foe.burning = 3;
	foe.armor.condition = 0;
}

/** A playthrough that met a kind of foe on a floor and beat some of them. */
function studied(species: FoeSpecies, floor: number, beaten: number, champions = 0): Progress {
	let progress = readyProgress();
	Object.assign(meetSpecies(progress.bestiary, species, floor), { beaten, champions });
	return progress;
}

/** What is known of a kind of foe, as verdicts. */
function known(progress: Progress, species: FoeSpecies): string[] {
	return natureKnown(progress, species).flatMap(({ isKnown, verdict }) =>
		isKnown ? [verdict] : [],
	);
}

describe("meeting a foe", () => {
	test("writes down its floor once it is awake, and nothing while it sleeps", () => {
		let game = createFight(["skeleton"], { floor: 4, at: { x: 40, y: 165 } });
		let [foe] = game.room.foes;
		foe!.x = 280;
		foe!.y = 60;
		foe!.action = { kind: "idle", time: 0 };
		stepWith(game, foe!, "idle");
		expect(pageOf(game.progress.bestiary, "skeleton")).toBeNull();
		stepWith(game, foe!, "hunt");
		expect(pageOf(game.progress.bestiary, "skeleton")).toEqual({
			species: "skeleton",
			met: [{ from: 4, to: 4 }],
			beaten: 0,
			champions: 0,
			depths: [],
		});
	});

	/** Takes one step with a foe held in a state. */
	function stepWith(game: ReturnType<typeof createFight>, foe: Foe, kind: "idle" | "hunt"): void {
		foe.action = { kind, time: 0 };
		game.step(NO_CONTROLS);
	}

	test("joins the floors that follow each other", () => {
		let spans = [4, 9, 6, 5, 5, 20].reduce(withFloor, [] as ReturnType<typeof withFloor>);
		expect(spans).toEqual([
			{ from: 4, to: 6 },
			{ from: 9, to: 9 },
			{ from: 20, to: 20 },
		]);
	});
});

describe("beating one", () => {
	test("counts it whoever or whatever takes it down, and a stronger one apart", () => {
		let game = createFight(["skeleton", { species: "bat", strong: true }], { awake: true });
		for (let foe of game.room.foes) burnDown(foe);
		run(game, 4);
		let { bestiary } = game.progress;
		expect(pageOf(bestiary, "skeleton")).toMatchObject({ beaten: 1, champions: 0 });
		expect(pageOf(bestiary, "bat")).toMatchObject({ beaten: 1, champions: 1 });
	});
});

describe("weak points", () => {
	let { falls, harm } = BESTIARY.spots;

	/** A fight on floor 5 with a skeleton, after some of its kind fell at the depth of a floor. */
	function after(count: number, floor = 5) {
		let game = createFight(["skeleton"], { awake: true, floor: 5 });
		if (count > 0) {
			addFalls(meetSpecies(game.progress.bestiary, "skeleton", floor), floor, count);
		}
		return game;
	}

	/** The life fire takes from the skeleton in half a second, with nobody's hand in it. */
	function burnt(game: ReturnType<typeof after>): number {
		let foe = game.room.foes[0]!;
		Object.assign(foe, { life: 100, burning: 3 });
		run(game, 0.5);
		return 100 - foe.life;
	}

	test("are known with the last of so many falls, and told that once", () => {
		let game = after(falls - 1);
		burnDown(game.room.foes[0]!);
		for (let steps = 0; steps < 60; steps++) game.step(NO_CONTROLS);

		expect(game.takeEvents().filter(({ kind }) => kind === "spots-known")).toEqual([
			expect.objectContaining({ species: "skeleton", floors: { from: 1, to: 15 } }),
		]);
		expect(insightOn(game.progress, "skeleton", 15)).toBe(harm);
	});

	test("make everything hurt that kind more, and only at that depth", () => {
		let plain = burnt(after(falls - 1));

		expect(burnt(after(falls))).toBeCloseTo(plain * harm);
		expect(burnt(after(falls, 20))).toBeCloseTo(plain);
		expect(insightOn(after(falls).progress, "skeleton", 16)).toBe(1);
		expect(insightOn(after(falls).progress, "bat", 5)).toBe(1);
	});

	test("make a companion or an ally hit as hard as the character", () => {
		for (let harm of ["returned", "ally", "companion"] as const) {
			let [plain, sharp] = [after(0), after(falls)].map((game) => {
				let foe = game.room.foes[0]!;
				foe.life = 100;
				foe.armor.condition = 0;
				hurt(game, foe, { power: 1, direction: { x: 1, y: 0 } }, 0, { harm });
				return 100 - foe.life;
			});
			expect(sharp! / plain!, harm).toBeCloseTo(BESTIARY.spots.harm);
		}
	});

	test("get through an armor in fewer hits, even one that stops them all", () => {
		let [plain, sharp] = [0, falls].map((count) => {
			let game = createFight(["skeleton"], { awake: true, floor: 100 });
			if (count > 0) addFalls(meetSpecies(game.progress.bestiary, "skeleton", 100), 100, count);
			let foe = game.room.foes[0]!;
			let hits = 0;
			while (game.room.foes.includes(foe) && hits < 50) {
				foe.action = { kind: "hunt", time: 0 };
				hurt(game, foe, { power: 1, direction: { x: 1, y: 0 } }, 0);
				hits++;
			}
			return hits;
		});
		expect(sharp!).toBeLessThan(plain!);
	});

	test("are never known of what is met alone", () => {
		let progress = readyProgress();
		for (let species of ["bellringer", "hydra"] as const) {
			addFalls(meetSpecies(progress.bestiary, species, 59), 59, 999);
			expect(spotsOf(progress, species)).toEqual([]);
			expect(insightOn(progress, species, 59)).toBe(1);
		}
	});
});

describe("what is known", () => {
	let { common } = BESTIARY.learns;

	test("a common foe tells one thing after another", () => {
		let steps = [common.weak - 1, common.weak, common.first, common.second];
		expect(steps.map((beaten) => known(studied("skeleton", 50, beaten), "skeleton"))).toEqual([
			[],
			["weak"],
			["weak", "resists"],
			["weak", "resists", "resists"],
		]);
		expect(natureKnown(studied("skeleton", 50, 2), "skeleton")[0]!.left).toBe(common.weak - 2);
	});

	test("a champion counts as more than one", () => {
		let few = Math.ceil(common.weak / BESTIARY.champion);
		expect(known(studied("skeleton", 1, few, few), "skeleton")).toEqual(["weak"]);
	});

	test("a wanderer and a boss need very few", () => {
		expect(known(studied("bellringer", 20, 1), "bellringer")).toEqual(["weak", "resists"]);
		expect(natureKnown(studied("bellringer", 20, 2), "bellringer")).toSatisfy((all: []) =>
			all.every(({ isKnown }) => isKnown),
		);
		expect(known(studied("hydra", 59, 1), "hydra")).toEqual(["weak", "resists"]);
		expect(known(studied("hydra", 59, 3), "hydra")).toEqual([
			"weak",
			"resists",
			"immune",
			"resists",
		]);
	});

	test("a hit that already told it is enough", () => {
		let progress = studied("skeleton", 1, 0);
		let [weak] = natureKnown(progress, "skeleton");
		progress.findings = [{ species: "skeleton", damage: weak!.damage, times: 1 }];
		expect(known(progress, "skeleton")).toEqual(["weak"]);
	});

	test("what only shows deeper than it was met is left out", () => {
		expect(natureKnown(studied("skeleton", 5, 99), "skeleton")).toHaveLength(2);
		expect(natureKnown(studied("skeleton", 5, 99), "skeleton")[1]).toMatchObject({
			from: 16,
			championsFrom: 1,
		});
		expect(natureKnown(studied("skeleton", 16, 99), "skeleton")).toHaveLength(3);
	});
});

describe("the ones with a name", () => {
	test("a wanderer that wins is counted, and remembered with that once it falls", () => {
		let game = createFight(["bellringer"], { floor: 6, awake: true });
		let [foe] = game.room.foes;
		game.lastBlow = {
			by: "foe",
			id: foe!.id,
			species: "bellringer",
			strong: false,
			rare: false,
			isChampion: false,
		};
		fall(game);
		fall(game);
		expect(winsOf(game.progress.bestiary, "bellringer")).toBe(2);
		game.hero.action = { kind: "free" };
		burnDown(foe!);
		run(game, 4);
		expect(game.progress.bestiary.fallen).toEqual([
			{ kind: "wanderer", name: null, species: "bellringer", floor: 6, wins: 2, day: 1 },
		]);
		expect(game.progress.bestiary.wins).toEqual([]);
	});

	test("a rival falls with its name, its floor and every time it won", () => {
		let game = createFight([{ species: "wolf", strong: true }], { floor: 3, awake: true });
		let { bestiary, rivals } = game.progress;
		let place = { floor: 3, room: 0, x: 160, y: 100 };
		let rival = { id: "rival-1", name: "Gromak", species: "wolf" as const, rank: 2 as const };
		let title = { id: "second.twice" } as const;
		rivals.waiting = [{ ...rival, ...place, title, traits: [], holds: nothing() }];
		game.room.foes[0]!.rival = "rival-1";
		burnDown(game.room.foes[0]!);
		run(game, 4);
		expect(bestiary.fallen).toEqual([
			{ kind: "rival", name: "Gromak", title, species: "wolf", floor: 3, wins: 2, day: 1 },
		]);
	});

	test("keeps the latest ones only", () => {
		let bestiary = newBestiary();
		for (let floor = 1; floor <= BESTIARY.fallen + 5; floor++) {
			noteFallen(bestiary, {
				kind: "rival",
				name: `${floor}`,
				species: "bat",
				floor,
				wins: 1,
				day: 1,
			});
		}
		expect(bestiary.fallen).toHaveLength(BESTIARY.fallen);
		expect(bestiary.fallen[0]!.floor).toBe(BESTIARY.fallen + 5);
	});
});

describe("being asked for one", () => {
	test("a job puts its kind in as asked for, with nothing learned", () => {
		let { progress } = startGame(3);
		let goal = { kind: "hunt", species: "berserker", count: 5 } as const;
		expect(isSuccess(takeJob(progress, { id: "job", goal, pay: 10, due: 3 }))).toBe(true);
		expect(progress.bestiary).toEqual({ ...newBestiary(), asked: ["berserker"] });
	});
});

describe("where one can be found", () => {
	test("only tells the floors already reached", () => {
		let progress = readyProgress();
		progress.world.charted = 14;
		progress.deepest = 4;
		expect(homeOf(3, progress, "skeleton").at(-1)!.to).toBeLessThanOrEqual(4);
		expect(homeOf(3, progress, "minotaur")).toEqual([]);
		progress.deepest = 14;
		expect(homeOf(3, progress, "minotaur")).toEqual([{ from: 14, to: 14 }]);
	});
});

describe("saves", () => {
	/** Reads a save, which has to be a good one. */
	async function read(stored: string) {
		let save = await readSave(stored);
		if (!isSuccess(save)) throw save.error;
		return save.data.progress;
	}

	test("one from before the bestiary opens with the common foes of the floors it reached", async () => {
		let progress = await read(BEFORE_STYLES);
		let { pages, ...rest } = progress.bestiary;
		expect(progress.deepest).toBeGreaterThan(1);
		expect(rest).toEqual({ asked: [], fallen: [], wins: [], told: [], isWhole: false });
		expect(pages.map(({ species }) => species)).toContain("skeleton");
		for (let { beaten, champions, met, species } of pages) {
			expect({ beaten, champions, met }).toEqual({
				beaten: 0,
				champions: 0,
				met: homeOf(10, progress, species),
			});
			expect(met.at(-1)!.to).toBeLessThanOrEqual(progress.deepest);
			expect([rarityOf(species), known(progress, species)]).toEqual(["common", []]);
		}
	});

	test("one that never went down opens with an empty bestiary", () => {
		let progress = readyProgress();
		progress.deepest = 0;
		expect(bestiaryFrom(3, progress)).toEqual(newBestiary());
	});

	test("one comes back as it was written", async () => {
		let progress = studied("skeleton", 4, 7, 1);
		progress.bestiary.asked.push("berserker");
		let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress, trip: null };
		expect((await read(JSON.stringify(save))).bestiary).toEqual(progress.bestiary);
	});

	test("one from before a foe changed forgets what is no longer so, and keeps its rumors", async () => {
		let progress = readyProgress();
		let about = { species: "salamander", by: "neighbor-1", day: 1 } as const;
		let weak = { kind: "weak", damage: "ice" } as const;
		let fire = { kind: "resists", damage: "fire" } as const;
		let rumor = { ...about, claim: weak, standing: "rumor" } as const;
		let proven = { ...about, claim: fire, standing: "known" } as const;
		let floor = { ...about, claim: { kind: "floor", floor: 47 }, standing: "right" } as const;
		progress.bestiary.told = [
			{ ...about, claim: weak, standing: "known" },
			{ ...about, claim: weak, standing: "right" },
			rumor,
			proven,
			floor,
		];
		progress.findings = [{ species: "salamander", damage: "ice", times: 3 }];
		let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress, trip: null };
		let opened = await read(JSON.stringify(save));

		expect(opened.bestiary.told).toEqual([rumor, proven, floor]);
		expect(known(opened, "salamander")).toEqual(["resists"]);
	});

	test("one from before each depth had its count shares its falls among the floors of each", async () => {
		let progress = studied("skeleton", 4, 40, 5);
		progress.bestiary.pages[0]!.met = [{ from: 13, to: 17 }];
		let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress, trip: null };
		let older = JSON.stringify(save, (key, value) => (key === "depths" ? undefined : value));

		expect(pageOf((await read(older)).bestiary, "skeleton")!.depths).toEqual([
			{ from: 1, falls: 30 },
			{ from: 16, falls: 20 },
		]);
	});

	test("an older playthrough gets what its save proves", () => {
		let progress = readyProgress();
		let place = { floor: 8, room: 0, x: 0, y: 0, rank: 1 as const, traits: [], holds: nothing() };
		progress.world.bosses = [{ floor: 14, day: 9 }];
		progress.findings = [{ species: "bat", damage: "pierce", times: 1 }];
		progress.rivals.waiting = [{ id: "rival-1", name: "Gromak", species: "wolf", ...place }];
		let goal = { kind: "hunt", species: "berserker", count: 5 } as const;
		progress.jobs.taken = { id: "job", goal, pay: 1, due: 3, done: 0 };
		let bestiary = bestiaryFrom(3, progress);
		expect(bestiary.pages).toEqual([
			{ species: "bat", met: [], beaten: 0, champions: 0, depths: [] },
			{
				species: {
					caves: "minotaur",
					forest: "arachne",
					ruins: "hydra",
					forge: "talos",
					frozen: "fenrir",
					abyss: "fafnir",
				}[bossRuleOf(3, 14, progress.world)],
				met: [{ from: 14, to: 14 }],
				beaten: 1,
				champions: 0,
				depths: [],
			},
			{ species: "wolf", met: [{ from: 8, to: 8 }], beaten: 0, champions: 0, depths: [] },
		]);
		expect(bestiary.asked).toEqual(["berserker"]);
		expect(bestiary.fallen).toEqual([]);
	});
});
