/**
 * What each cheat does to a playthrough, the mark it leaves, who cannot use them, and that the game goes on
 * from there: the way back, the jobs, the missions and the saved game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goHome, growthAt, readyProgress, startGame } from "~/app/test/game";

import type { CommissionRequest } from "../economy/state";
import type { Game } from "../engine";
import type { GodId } from "../types";

import { BESTIARY } from "../bestiary/balance";
import { hasMore, insightOn, natureKnown } from "../bestiary/lore";
import { noteBeaten } from "../bestiary/notes";
import { meetSpecies, pageOf } from "../bestiary/state";
import { FACINGS } from "../combat";
import { newProgress, NO_CONTROLS } from "../engine";
import { isBoss } from "../foes/bosses";
import { createFoe } from "../foes/create";
import { gemsIn } from "../gems";
import { levelOf } from "../growth/layers";
import { roomIn } from "../inventory";
import { DEFAULT_LOOK } from "../look";
import { SPELLBOOK, SPELLS } from "../magic/spells";
import { readSave, SAVE_VERSION } from "../save";
import { strikeHero } from "../strikes";
import { GODS, SPECIES } from "../types";
import { veteranOn } from "../veterans/veterans";
import { newWorld } from "../world/memory";
import { isDoorOpen } from "../world/story";

import type { Cheat } from "./cheats";

import { DEEPEST, PURSES } from "./balance";
import { refusalOf } from "./cheats";
import { noCheats } from "./state";

/** A shield made to measure. */
const SHIELD: CommissionRequest = {
	piece: { type: "shield" },
	material: "steel",
	level: 9,
	properties: 2,
	chosen: [],
};

/** One of each kind, for what holds for all of them. */
const EVERY: ReadonlyArray<Cheat> = [
	{ kind: "floor", floor: 9 },
	{ kind: "purse", of: "coins", amount: 1000 },
	{ kind: "attribute", attribute: "strength" },
	{ kind: "attributes", to: "next" },
	{ kind: "level" },
	{ kind: "god", god: "athena" },
	{ kind: "spell", spell: "storm", slot: 0, level: 4 },
	{ kind: "lasting", cheat: "life", isOn: true },
	{ kind: "gems", count: 10 },
	{ kind: "bestiary" },
	{ kind: "craft", request: SHIELD },
	{ kind: "named", request: { unique: "gram", level: 9, material: null } },
];

/** A playthrough at home whose god is chosen. */
function play(change: Partial<ReturnType<typeof readyProgress>> = {}): Game {
	return startGame(5, { ...readyProgress(), god: "tyr", ...change });
}

/** The mission of a god waiting on a floor, for a character who may go that deep. */
function taken(god: (typeof GODS)[number], floor: number) {
	let growth = growthAt(2);
	return { god, growth: { ...growth, mission: { state: "taken", tries: 1, god, floor } as const } };
}

/** Lets some steps go by with nothing pressed. */
function wait(game: Game, steps = 1): void {
	for (let step = 0; step < steps; step++) game.step(NO_CONTROLS);
}

/** Reads a playthrough again after keeping it. */
async function keep({ progress, seed }: Game) {
	let text = JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress });
	return unwrap(await readSave(text)).progress;
}

describe("the mark", () => {
	test.each(EVERY)("$kind marks the playthrough, and the mark is saved", async (cheat) => {
		let game = play();
		expect(game.progress.cheats.used).toBe(false);
		expect(game.cheat(cheat)).toBeNull();
		game.travelTo(0);
		expect((await keep(game)).cheats.used).toBe(true);
	});

	test("it stays once every cheat is off again", () => {
		let game = play();
		game.cheat({ kind: "lasting", cheat: "mana", isOn: true });
		game.cheat({ kind: "lasting", cheat: "mana", isOn: false });
		expect(game.progress.cheats).toEqual({ ...noCheats(), used: true });
	});

	test("a game saved before the cheats never used one", async () => {
		let { cheats: _, ...old } = readyProgress();
		let text = JSON.stringify({
			version: SAVE_VERSION,
			seed: 1,
			look: DEFAULT_LOOK,
			progress: old,
		});
		expect(unwrap(await readSave(text)).progress.cheats).toEqual(noCheats());
	});
});

test("a game saved before endless stamina has it off, and keeps the rest as it was", async () => {
	let progress = readyProgress();
	let { stamina: _, ...older } = { ...progress.cheats, used: true, life: true };
	let old = { ...progress, cheats: older };
	let text = JSON.stringify({ version: SAVE_VERSION, seed: 1, look: DEFAULT_LOOK, progress: old });
	expect(unwrap(await readSave(text)).progress.cheats).toEqual({
		...noCheats(),
		used: true,
		life: true,
	});
});

describe("who cannot use them", () => {
	test.each(EVERY)("$kind does nothing to a character with one life", (cheat) => {
		let world = newWorld({ seed: 5, run: "one", hardcore: true });
		let game = play({ world });
		let before = structuredClone(game.progress);
		expect(game.cheat(cheat)).toBe("hardcore");
		expect(game.progress).toEqual(before);
		expect(game.place).toBe("home");
	});

	test("floors, gods, gems and equipment wait until a new character is registered", () => {
		let game = startGame(5, newProgress());
		expect(EVERY.map(({ kind }) => refusalOf(game, kind))).toEqual([
			"errand",
			null,
			null,
			null,
			null,
			"errand",
			null,
			null,
			"errand",
			null,
			"errand",
			"errand",
		]);
	});
});

describe("going to a floor", () => {
	test.each([1, 7, 15, 74, 75, 76, 120, DEEPEST])("arrives at floor %i and plays on", (floor) => {
		let game = play();
		game.cheat({ kind: "floor", floor });
		expect(game).toMatchObject({ place: "floor", floor, gate: null, current: 0 });
		expect(game.progress.deepest).toBe(floor);
		wait(game, 120);
		expect(game.floor).toBe(floor);
	});

	test("the Abyss opens, and its guardian leaves their weapon and goes to the city", () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 76 });
		expect(isDoorOpen(game.progress.world)).toBe(true);
		expect(game.progress.world.story.guardian).toBe("home");
		expect(game.room.fixtures.some(({ kind }) => kind === "loot")).toBe(true);
	});

	test("floor 75 keeps its guardian and the door shut", () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 75 });
		expect(isDoorOpen(game.progress.world)).toBe(false);
	});

	test("the way back, the day and the job go on, and the game can be kept", async () => {
		let game = play();
		let { day } = game.progress;
		let jobs = structuredClone(game.progress.jobs);
		game.cheat({ kind: "floor", floor: 20 });
		wait(game, 10);
		game.travelTo(0);
		expect(game.place).toBe("town");
		expect(game.progress.day).toBe(day);
		expect(game.progress.jobs.taken).toEqual(jobs.taken);
		goHome(game);
		let kept = await keep(game);
		expect(startGame(5, kept).progress.deepest).toBe(20);
	});

	test("goes from one floor to another, and from inside a building", () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 12 });
		game.cheat({ kind: "floor", floor: 3 });
		expect(game).toMatchObject({ place: "floor", floor: 3 });
		expect(game.progress.deepest).toBe(12);
	});

	test("the mission waiting on that floor is there", () => {
		let game = play(taken("tyr", 8));
		game.cheat({ kind: "floor", floor: 8 });
		expect(game.rooms.flatMap(({ foes }) => foes).some(({ isMission }) => isMission)).toBe(true);
	});
});

describe("coins, attributes and level", () => {
	test.each(PURSES)("gives %i coins or crystals, over what there is", (amount) => {
		let game = play();
		game.progress.coins = 7;
		game.cheat({ kind: "purse", of: "coins", amount });
		expect(game.progress).toMatchObject({ coins: 7 + amount, crystals: 0 });
		game.cheat({ kind: "purse", of: "crystals", amount });
		game.cheat({ kind: "purse", of: "crystals", amount });
		expect(game.progress).toMatchObject({ coins: 7 + amount, crystals: 2 * amount });
	});

	test("a fortune is still whole after the game is saved", async () => {
		let game = play();
		for (let time = 0; time < 500; time++) {
			game.cheat({ kind: "purse", of: "coins", amount: 100_000 });
			game.cheat({ kind: "purse", of: "crystals", amount: 100_000 });
		}
		let { progress, seed } = game;
		let { coins, crystals } = progress;
		expect(coins).toBeGreaterThanOrEqual(50_000_000);
		let text = JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress });
		expect(unwrap(await readSave(text)).progress).toMatchObject({ coins, crystals });
	});

	test("raises an attribute one letter, up to the last", () => {
		let game = play();
		game.cheat({ kind: "attribute", attribute: "magic" });
		expect(game.progress.attributes.magic).toBe(100);
		for (let time = 0; time < 12; time++) game.cheat({ kind: "attribute", attribute: "magic" });
		expect(game.progress.attributes.magic).toBe(999);
	});

	test("raises every attribute at once, by a letter or to the last one", () => {
		let game = play();
		game.cheat({ kind: "attribute", attribute: "magic" });
		game.cheat({ kind: "attributes", to: "next" });
		expect(game.progress.attributes).toMatchObject({ strength: 100, agility: 100, magic: 200 });
		game.cheat({ kind: "attributes", to: "top" });
		expect(Object.values(game.progress.attributes)).toEqual([999, 999, 999, 999, 999]);
	});

	test("goes up a level and chooses its skill, and the next mission is open", () => {
		let game = play();
		game.cheat({ kind: "level" });
		expect(levelOf(game.progress.growth)).toBe(2);
		expect(game.prayer?.step).toBe("feat");
		game.answerPrayer(true);
		expect(game.prayer?.step).toBe("choose");
		game.answerPrayer(true, 1);
		expect(game.prayer).toBeNull();
		expect(game.progress.growth.skills).toHaveLength(1);
		expect(game.progress.growth.mission.state).toBe("open");
	});

	test("goes up many levels, and the game can still be kept", async () => {
		let game = play();
		for (let level = 0; level < 30; level++) game.cheat({ kind: "level" });
		expect(levelOf((await keep(game)).growth)).toBe(31);
		while (game.prayer !== null) game.answerPrayer(true);
		expect(new Set(game.progress.growth.skills.map(({ skill }) => skill)).size).toBe(30);
	});
});

describe("changing god", () => {
	test.each(GODS)("worships %s, and plays on", (god) => {
		let game = play({ god: god === "tyr" ? "neith" : "tyr" });
		game.cheat({ kind: "god", god });
		expect(game.progress.god).toBe(god);
		game.cheat({ kind: "floor", floor: 2 });
		wait(game, 30);
		expect(game.floor).toBe(2);
	});

	test.each(GODS)("in the middle of the mission of %s, leaves none of it behind", (god) => {
		let game = play(taken(god, 8));
		game.cheat({ kind: "floor", floor: 8 });
		wait(game, 5);
		let next: GodId = god === "tyr" ? "neith" : "tyr";
		game.cheat({ kind: "god", god: next });
		expect(game).toMatchObject({ place: "floor", floor: 8, trip: { attempt: null } });
		expect(game.progress.god).toBe(next);
		expect(game.progress.growth.mission).toEqual({ state: "open", tries: 1 });
		let foes = game.rooms.flatMap((room) => room.foes);
		expect(foes.some(({ isGiant, isMission }) => isMission === true || isGiant === true)).toBe(
			false,
		);
		wait(game, 30);
	});

	test("a character without a god chooses one, with their gift", () => {
		let game = play({ god: null });
		game.cheat({ kind: "god", god: "athena" });
		expect(game.progress.god).toBe("athena");
		expect(game.gift?.god).toBe("athena");
	});
});

describe("spells", () => {
	test.each(SPELLS)("%s can be taught with its last effect", (spell) => {
		let last = SPELLBOOK[spell].improvements.at(-1)!.level;
		let game = play();
		game.cheat({ kind: "spell", spell, slot: 0, level: last });
		expect(game.progress.magic.slots[0]).toMatchObject({ spell, level: last });
	});

	test("learns any spell at any level, in the place asked", () => {
		let game = play();
		game.cheat({ kind: "spell", spell: "meteor", slot: 2, level: 17 });
		expect(game.progress.magic.slots[2]).toEqual({ spell: "meteor", level: 17, uses: 0 });
		expect(game.magic.progress.slots[2]?.spell).toBe("meteor");
	});

	test("a spell already known moves there, and never takes two places", () => {
		let game = play();
		game.cheat({ kind: "spell", spell: "meteor", slot: 0, level: 1 });
		game.cheat({ kind: "spell", spell: "spark", slot: 1, level: 1 });
		game.cheat({ kind: "spell", spell: "meteor", slot: 1, level: 9 });
		let known = game.progress.magic.slots.map((slot) => slot?.spell ?? null);
		expect(known).toEqual(["spark", "meteor", null]);
	});
});

describe("the ones that last", () => {
	test("endless life closes every wound, so no blow is the last", () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 1 });
		game.cheat({ kind: "lasting", cheat: "life", isOn: true });
		for (let blow = 0; blow < 12; blow++) {
			game.hero.safe = 0;
			strikeHero(game, { power: 9999, direction: { x: 0, y: -1 } });
			wait(game);
		}
		expect(game.hero.action.kind).not.toBe("fallen");
		expect(game.hero.wounds).toBe(0);
	});

	test.each([
		["running", { ...NO_CONTROLS, run: true, move: { x: 1, y: 0 } }],
		["heavy blows", { ...NO_CONTROLS, right: true }],
		["the shield", { ...NO_CONTROLS, left: true }],
	])("endless stamina: %s takes none of it", (_, controls) => {
		let game = play();
		game.cheat({ kind: "floor", floor: 1 });
		for (let { foes } of game.rooms) foes.length = 0;
		game.cheat({ kind: "lasting", cheat: "stamina", isOn: true });
		for (let step = 0; step < 400; step++) {
			let isPressed = step % 40 < 30;
			game.step({ ...controls, right: controls.right && isPressed });
			expect(game.hero.stamina).toBe(game.effects.stamina);
		}
	});

	test("endless stamina: rolling over and over never tires", () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 1 });
		for (let { foes } of game.rooms) foes.length = 0;
		game.cheat({ kind: "lasting", cheat: "stamina", isOn: true });
		game.takeEvents();
		for (let step = 0; step < 400; step++) {
			game.step({ ...NO_CONTROLS, dodge: step % 2 === 0, move: { x: 0, y: 1 } });
		}
		expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("tired");
		expect(game.hero.stamina).toBe(game.effects.stamina);
	});

	test("endless stamina: the shield holds the strongest blow, which breaks the guard without it", () => {
		let blowOn = (isOn: boolean) => {
			let game = play();
			game.cheat({ kind: "floor", floor: 1 });
			game.cheat({ kind: "lasting", cheat: "stamina", isOn });
			for (let { foes } of game.rooms) foes.length = 0;
			for (let step = 0; step < 60; step++) game.step({ ...NO_CONTROLS, left: true });
			expect(game.hero.guard).not.toBeNull();
			let { x, y } = FACINGS[game.hero.facing];
			let landed = strikeHero(game, { power: 9999, direction: { x: -x, y: -y } });
			return { landed, stamina: game.hero.stamina, full: game.effects.stamina };
		};
		let held = blowOn(true);
		expect(held).toMatchObject({ landed: "blocked", stamina: held.full });
		expect(blowOn(false).landed).not.toBe("blocked");
	});

	test("endless mana fills the bar at every step", () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 1 });
		game.cheat({ kind: "lasting", cheat: "mana", isOn: true });
		game.magic.mana = 0;
		wait(game);
		expect(game.magic.mana).toBe(game.magicStats.mana);
	});

	test("every foe is rare on this floor and on the next ones, bosses aside", () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 4 });
		game.cheat({ kind: "lasting", cheat: "rare", isOn: true });
		for (let floor of [4, 6, 8]) {
			game.cheat({ kind: "floor", floor });
			wait(game);
			let all = game.rooms.flatMap((room) => room.foes);
			let foes = all.filter(({ species }) => !isBoss(species));
			expect(foes).not.toHaveLength(0);
			expect(foes.every(({ rare }) => rare)).toBe(true);
		}
	});

	test("a boss stays the only one of its kind", () => {
		let game = play();
		game.cheat({ kind: "lasting", cheat: "rare", isOn: true });
		game.cheat({ kind: "floor", floor: 14 });
		wait(game);
		let bosses = [14, 15].flatMap((floor) => {
			game.cheat({ kind: "floor", floor });
			wait(game);
			return game.rooms.flatMap(({ foes }) => foes).filter(({ species }) => isBoss(species));
		});
		expect(bosses).not.toHaveLength(0);
		expect(bosses.some(({ rare }) => rare)).toBe(false);
	});

	test("they go on after the game is kept", async () => {
		let game = play();
		game.cheat({ kind: "lasting", cheat: "life", isOn: true });
		expect((await keep(game)).cheats).toEqual({ ...noCheats(), used: true, life: true });
	});
});

describe("the whole bestiary", () => {
	test("every kind is met with all it is, and none counts as beaten", () => {
		let game = play();
		expect(game.cheat({ kind: "bestiary" })).toBeNull();
		let { bestiary } = game.progress;
		expect(bestiary.pages.map(({ species }) => species).sort()).toEqual([...SPECIES].sort());
		for (let species of SPECIES) {
			expect(natureKnown(game.progress, species).every(({ isKnown }) => isKnown)).toBe(true);
			expect(hasMore(game.progress, species)).toBe(false);
			expect(pageOf(bestiary, species)!.beaten).toBe(0);
		}
		for (let floor of [1, 76, DEEPEST]) {
			expect(insightOn(game.progress, "slime", floor)).toBeGreaterThan(1);
		}
	});

	test("the veterans are named far into the Abyss, but the ones that already fell", () => {
		let game = play();
		game.cheat({ kind: "bestiary" });
		let { seen } = game.progress.veterans;
		expect(seen.at(-1)).toBeGreaterThan(140);
		for (let floor of seen) expect(veteranOn(5, game.progress, floor)).not.toBeNull();

		let later = play({ veterans: { seen: [], gone: [seen[0]!] } });
		later.cheat({ kind: "bestiary" });
		expect(later.progress.veterans.seen).toEqual(seen.slice(1));
	});

	test("it keeps what was already written, can be used again, and the save reads it back", async () => {
		let game = play();
		meetSpecies(game.progress.bestiary, "slime", 3).beaten = 80;
		game.cheat({ kind: "bestiary" });
		let once = structuredClone(game.progress);
		game.cheat({ kind: "bestiary" });
		expect(game.progress).toEqual(once);
		let page = pageOf(once.bestiary, "slime")!;
		expect(page).toMatchObject({ beaten: 80, met: [{ from: 3, to: 3 }] });
		expect((await keep(game)).bestiary).toEqual(once.bestiary);
	});

	test("a creature the game gains later joins when the playthrough is read again", async () => {
		let game = play();
		game.cheat({ kind: "bestiary" });
		let { bestiary } = game.progress;
		bestiary.pages = bestiary.pages.filter(({ species }) => species !== "slime");
		expect(pageOf((await keep(game)).bestiary, "slime")).not.toBeNull();
	});

	test("a fight that would teach where to hit a creature goes on as any other", () => {
		let game = play();
		game.cheat({ kind: "bestiary" });
		let page = pageOf(game.progress.bestiary, "slime")!;
		page.depths = [{ from: 1, falls: BESTIARY.spots.falls - 1 }];
		game.cheat({ kind: "floor", floor: 1 });
		noteBeaten(game, createFoe(900, "slime", { x: 80, y: 80 }, { floor: 1 }));
		expect(page.beaten).toBe(1);
	});
});

describe("every passage", () => {
	/** Whether the first room of the floor the character is on has its passage. */
	function isOpen(game: Game): boolean {
		return game.rooms[0]!.fixtures.some(({ kind }) => kind === "passage");
	}

	/** Turns the cheat on or off. */
	function turn(game: Game, isOn: boolean): void {
		expect(game.cheat({ kind: "lasting", cheat: "passages", isOn })).toBeNull();
	}

	test("they open on the floor underfoot and on any other, however deep, and the save keeps it", async () => {
		let game = play();
		game.cheat({ kind: "floor", floor: 2 });
		expect(isOpen(game)).toBe(false);
		turn(game, true);
		turn(game, true);
		expect(game.rooms[0]!.fixtures.filter(({ kind }) => kind === "passage")).toHaveLength(1);
		for (let floor of [3, 27, 88]) {
			game.cheat({ kind: "floor", floor });
			expect(isOpen(game)).toBe(true);
		}
		expect((await keep(game)).cheats.passages).toBe(true);
	});

	test("turned off, only the ones the character opened stay", () => {
		let game = play({ passages: [3] });
		turn(game, true);
		game.cheat({ kind: "floor", floor: 2 });
		turn(game, false);
		expect(isOpen(game)).toBe(false);
		game.cheat({ kind: "floor", floor: 3 });
		turn(game, true);
		turn(game, false);
		expect(isOpen(game)).toBe(true);
	});
});

describe("gems", () => {
	test("they go to the bag, with the ones already there", () => {
		let game = play();
		game.cheat({ kind: "gems", count: 1 });
		game.cheat({ kind: "gems", count: 100 });
		expect(gemsIn(game.progress)).toBe(101);
		expect(game.progress.bag.items.filter(({ type }) => type === "gem")).toHaveLength(1);
	});

	test("a full bag only takes them when it already has some", () => {
		let game = play();
		while (roomIn(game.progress, "bag") > 0) {
			game.cheat({ kind: "craft", request: SHIELD });
		}
		expect(game.cheat({ kind: "gems", count: 10 })).toBe("full");
		game.progress.bag.items.pop();
		expect(game.cheat({ kind: "gems", count: 10 })).toBeNull();
		expect(game.cheat({ kind: "gems", count: 10 })).toBeNull();
		expect(gemsIn(game.progress)).toBe(20);
	});
});
