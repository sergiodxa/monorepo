/**
 * Riding, played through the engine: the button that gets the character on and off, what moving takes
 * from the animal and spares its rider, the hearts it loses, and where it comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Foe, Gear } from "../types";
import type { RoomWorld } from "../world/types";

import { arena, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { FIXED_STEP, SPEED, STONE } from "../balance";
import { Game } from "../engine";
import { createFoe } from "../floor";
import { isAfraid } from "../foes/fear";
import { strike as strikeWith } from "../foes/marks";
import { plainShield } from "../gear";
import { DEFAULT_LOOK } from "../look";
import { readSave, SAVE_VERSION } from "../save";
import { isFinisher } from "../weapons/chain";
import { NOISE, noiseOf } from "../weapons/noise";

import type { MountId } from "./kinds";
import type { Mount } from "./riding";

import { HEARTS, HOOVES, RIDING_SPEED, VIGOR } from "./balance";
import { noMounts } from "./state";

/** The weapons that fill both hands, with a set of hits for each button. */
const LARGE = ["heavy-sword", "hammer", "cestus", "staff"] as const;

/** A character with an animal waiting to be called, among some foes. */
function rider(gear: Partial<Gear> = {}, foes: Foe[] = []): Game {
	let game = arena(gear, foes);
	game.cheat({ kind: "lasting", cheat: "mount", isOn: true });
	hold(game, {}, 0.05);
	return game;
}

/** A character on the animal, with foes that arrive once they are on it. */
function mounted(gear: Partial<Gear> = {}, foes: Foe[] = []): Game {
	let game = rider(gear);
	press(game, "dodge", 0.1);
	game.room.foes = foes;
	return game;
}

/** The animal of the character. */
function mountOf(game: Game): Mount {
	return game.hero.mount!;
}

/** Lands a blow on the character. */
function strike(game: Game): void {
	game.hero.safe = 0;
	game.strikeHero({ power: 1, direction: { x: 1, y: 0 } });
}

/** Makes the room one where nobody fights. */
function calm(game: Game): void {
	game.room.world = { ...game.room.world, kind: "camp", rules: [] } as unknown as RoomWorld;
}

describe("getting on and off", () => {
	test("the dodge button calls the animal for whoever stands still, and lets it go", () => {
		let game = rider();
		expect(press(game, "dodge", 0.1)).toEqual(["mounted"]);
		expect(mountOf(game).isRidden).toBe(true);
		expect(press(game, "dodge", 0.1)).toEqual(["dismounted"]);
		expect(mountOf(game).isRidden).toBe(false);
	});

	test("the button still rolls for whoever has no animal, moves, or has a foe awake", () => {
		let alone = arena({});
		expect(press(alone, "dodge", 0.1)).toContain("dodge");

		let moving = rider();
		expect(hold(moving, { move: { x: 1, y: 0 }, dodge: true }, 0.05)).toContain("dodge");
		expect(mountOf(moving).isRidden).toBe(false);

		let fighting = rider({}, [sturdy(dummy(1, 90))]);
		expect(press(fighting, "dodge", 0.1)).toContain("dodge");
		expect(mountOf(fighting).isRidden).toBe(false);
	});
});

describe("moving on it", () => {
	test("goes at its own speed, and runs with its bar in place of the stamina", () => {
		let game = mounted();
		let { stamina } = game.hero;
		let from = game.hero.x;
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.5);
		expect((game.hero.x - from) / 0.5).toBeGreaterThan(SPEED.run);
		expect(game.hero.stamina).toBe(stamina);
		expect(mountOf(game).vigor).toBeCloseTo(VIGOR.full - VIGOR.run * 0.5, 0);
	});

	test("walks for free, and its bar returns after a pause, sooner off its back", () => {
		let left = [true, false].map((isRidden) => {
			let game = mounted();
			Object.assign(mountOf(game), { vigor: 20, breath: VIGOR.delay, isRidden });
			hold(game, { move: { x: 1, y: 0 } }, 1);
			return mountOf(game).vigor;
		});
		expect(left[0]).toBeCloseTo(20 + VIGOR.ridden * 0.5, 0);
		expect(left[1]).toBeCloseTo(20 + VIGOR.resting * 0.5, 0);
	});

	test("walks once its bar runs out, until it has rested a little", () => {
		let game = mounted();
		mountOf(game).vigor = 0.1;
		expect(hold(game, { move: { x: 1, y: 0 }, run: true }, 0.1)).toContain("mount-tired");
		expect(game.running).toBe(false);
		let from = game.hero.x;
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.5);
		expect((game.hero.x - from) / 0.5).toBeCloseTo(RIDING_SPEED.walk, -1);
	});

	test("runs for free where nobody fights", () => {
		let game = mounted();
		calm(game);
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.4);
		expect(mountOf(game).vigor).toBe(VIGOR.full);
	});

	test("is heard from further than somebody on foot", () => {
		let game = mounted();
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.1);
		expect(noiseOf(game)).toBeCloseTo(HOOVES.run * game.effects.noise * game.conditions.noise);
	});
});

describe("dodging on it", () => {
	test("spends the bar of the animal and nothing of its rider, who is safe as in a roll", () => {
		let game = mounted({}, [sturdy(dummy(1, 90))]);
		let { stamina } = game.hero;
		expect(hold(game, { dodge: true }, 0.05)).toContain("dodge");
		expect(game.hero.stamina).toBe(stamina);
		expect(mountOf(game).vigor).toBe(VIGOR.full - VIGOR.dodge);
		strike(game);
		expect(mountOf(game).hearts).toBe(HEARTS);
	});

	test("goes no further through a blow than someone on foot", () => {
		let game = mounted({}, [sturdy(dummy(1, 90))]);
		hold(game, { right: true }, FIXED_STEP);
		let { x } = game.hero;
		hold(game, { move: { x: -1, y: 0 } }, 0.15);
		expect(game.hero.action.kind).toBe("swing");
		expect(x - game.hero.x).toBeGreaterThan(0);
		expect(x - game.hero.x).toBeLessThanOrEqual(SPEED.swing * 0.17);
	});

	test("with the bar empty, rolls off its back with the stamina of the character", () => {
		let game = mounted({}, [sturdy(dummy(1, 90))]);
		let { stamina } = game.hero;
		mountOf(game).vigor = VIGOR.dodge - 1;
		mountOf(game).breath = 9;
		expect(hold(game, { dodge: true }, 0.05)).toEqual(
			expect.arrayContaining(["dismounted", "dodge"]),
		);
		expect(game.hero.stamina).toBeLessThan(stamina);
		expect(mountOf(game).isRidden).toBe(false);
	});
});

describe("what tells one from another", () => {
	/** How far a dodge takes each animal, what it leaves of its bar, and how much of it returns in a second. */
	function measure(kind: MountId) {
		let game = mounted({}, [sturdy(dummy(1, 90))]);
		game.progress.mounts = { ...noMounts(), found: [kind] };
		hold(game, {}, FIXED_STEP);
		mountOf(game).isRidden = true;
		let from = game.hero.x;
		hold(game, { dodge: true, move: { x: -1, y: 0 } }, FIXED_STEP);
		hold(game, {}, 0.3);
		let far = from - game.hero.x;
		let { vigor } = mountOf(game);
		Object.assign(mountOf(game), { vigor: 10, breath: 0 });
		hold(game, {}, 1);
		return { far, spent: VIGOR.full - vigor, back: mountOf(game).vigor - 10 };
	}

	test("the lizard gets its bar back sooner, and the otter dodges further for more of it", () => {
		let [capybara, lizard, otter] = (["capybara", "lizard", "otter"] as const).map(measure);
		expect(lizard!.back).toBeGreaterThan(capybara!.back * 1.4);
		expect(lizard!.far).toBeLessThan(capybara!.far);
		expect(otter!.far).toBeGreaterThan(capybara!.far * 1.15);
		expect(otter!.spent).toBeGreaterThan(capybara!.spent);
		expect(otter!.back).toBeCloseTo(capybara!.back, 0);
	});

	/** A character on one of the animals, among foes who are awake. */
	function riding(kind: MountId, foes: Foe[]): Game {
		let game = mounted({}, foes);
		game.progress.mounts = { ...noMounts(), found: [kind] };
		hold(game, {}, FIXED_STEP);
		mountOf(game).isRidden = true;
		return game;
	}

	/** A foe who hunts the character. */
	function hunter(across: number): Foe {
		let foe = createFoe(across, "skeleton", { x: 160 + across, y: 120 });
		foe.action = { kind: "hunt", time: 0 };
		return foe;
	}

	test("the llama bears more hits than anybody", () => {
		expect(mountOf(riding("llama", [])).hearts).toBeGreaterThan(HEARTS + 1);
	});

	test("the fox is hardly heard, and the boar is from the furthest", () => {
		let [fox, capybara, boar] = (["fox", "capybara", "boar"] as const).map((kind) => {
			let game = riding(kind, []);
			hold(game, { move: { x: 1, y: 0 }, run: true }, 0.2);
			return noiseOf(game);
		});
		expect(fox!).toBeLessThan(NOISE.run);
		expect(boar!).toBeGreaterThan(capybara!);
	});

	test("the beetle lights further, only while it is ridden", () => {
		let game = riding("beetle", []);
		let lit = game.conditions.sight;
		mountOf(game).isRidden = false;
		expect(lit).toBeGreaterThan(game.conditions.sight * 1.3);
	});

	test("the smell of the skunk scares awake foes as its rider is hit, once every few seconds", () => {
		let [near, asleep] = [hunter(30), hunter(-30)];
		let game = riding("skunk", [near, asleep]);
		asleep.action = { kind: "idle", time: 0 };
		strike(game);
		expect(isAfraid(near)).toBe(true);
		expect(isAfraid(asleep)).toBe(false);
		near.mind!.afraid = null;
		strike(game);
		expect(isAfraid(near)).toBe(false);
	});

	test("the dodge of the boar pushes whoever it passes, for no wound", () => {
		let foe = hunter(0);
		let game = riding("boar", []);
		Object.assign(foe, { x: game.hero.x + 24, y: game.hero.y });
		game.room.foes = [foe];
		let { life } = foe;
		let from = foe.x;
		let events = hold(game, { move: { x: 1, y: 0 }, dodge: true }, 0.2);
		expect(events).toContain("mount-bumped");
		expect(foe.x).toBeGreaterThan(from + 5);
		expect(foe.life).toBe(life);
	});

	test("whoever hits the rider of the porcupine from up close is pricked, and nobody from afar", () => {
		for (let [kind, isPricked] of [
			["porcupine", true],
			["capybara", false],
		] as const) {
			let foe = sturdy(hunter(20));
			let game = riding(kind, [foe]);
			game.takeEvents();
			let direction = { x: -1, y: 0 };
			game.hero.safe = 0;
			strikeWith(game, foe, { direction, power: 1, effects: null });
			let kinds = game.takeEvents().map((event) => event.kind);
			expect(kinds.includes("mount-pricked")).toBe(isPricked);
		}
	});

	test.each(["skunk", "boar", "porcupine"] as const)(
		"the %s wins no room while its rider stands still",
		(kind) => {
			let foes = [hunter(30), hunter(-30)];
			hold(riding(kind, foes), {}, 40);
			expect(foes.some(({ life }) => life > 0)).toBe(true);
		},
	);
});

describe("fighting on it", () => {
	test("raises no shield", () => {
		let game = mounted({ left: plainShield("shield", "iron") }, [sturdy(dummy(1, 90))]);
		hold(game, { left: true }, 0.2);
		expect(game.hero.guard).toBeNull();
	});

	test("strikes from the saddle for stamina alone, with no charged hit", () => {
		let game = mounted({ right: weapon("long-sword") }, [sturdy(dummy(1, 90))]);
		let { stamina } = game.hero;
		hold(game, { right: true }, 1.5);
		expect(game.hero.action.kind).toBe("free");
		expect(game.hero.stamina).toBeLessThanOrEqual(stamina);
		expect(mountOf(game).vigor).toBe(VIGOR.full);
	});

	test.each([
		"dagger",
		"short-sword",
		"long-sword",
		"spear",
		"trident",
		"scepter",
		...LARGE,
	] as const)("strikes over and over with a %s, and never with its last hit", (kind) => {
		for (let button of ["right", "left"] as const) {
			let game = mounted({ right: weapon(kind) }, [sturdy(dummy(1, 90))]);
			let steps = new Set<number>();
			for (let count = 0; count < 10; count++) {
				game.hero.stamina = 100;
				for (let step = 0; step < 40; step++) {
					hold(game, { [button]: step < 2 }, FIXED_STEP);
					let { action } = game.hero;
					if (action.kind === "swing") steps.add(action.step);
					expect(["free", "swing"]).toContain(action.kind);
				}
			}
			let isUsed = button === "right" || LARGE.some((large) => large === kind);
			expect(steps.size > 0).toBe(isUsed);
			expect([...steps].some((step) => isFinisher(kind, step))).toBe(false);
		}
	});

	test("a thrust stays where the animal stands", () => {
		let game = mounted({ right: weapon("spear") }, [sturdy(dummy(1, 90))]);
		let { x } = game.hero;
		press(game, "right", 0.5);
		expect(game.hero.x).toBe(x);
	});

	test("the last shot of a sling leads to no charged hit of the other hand", () => {
		for (let isRiding of [true, false]) {
			let gear = { right: weapon("sling"), left: weapon("dagger", "left") };
			let game = isRiding ? mounted(gear) : arena(gear);
			game.room.foes = [sturdy(dummy(1, 120))];
			game.hero.link = { hand: "right", time: 1 };
			game.hero.stamina = 100;
			hold(game, { left: true }, FIXED_STEP);
			expect(game.hero.action.kind).toBe(isRiding ? "swing" : "spin");
		}
	});

	test.each(["bow", "sling", "chakram"] as const)("draws a %s all the way, slowly", (kind) => {
		let game = mounted({ right: weapon(kind) }, [sturdy(dummy(1, 90))]);
		let { x } = game.hero;
		let heard = hold(game, { right: true, move: { x: -1, y: 0 } }, 1.5);
		expect(heard).toContain("charged");
		expect(x - game.hero.x).toBeLessThan(RIDING_SPEED.charge * 1.55);
		expect(hold(game, {}, 0.3)).toContain("loosed");
	});
});

describe("using things on it", () => {
	test("drinks at a slow walk, and stays on", () => {
		let game = mounted();
		game.hero.wounds = 1;
		Object.assign(game.progress.belt, { potions: 1, selected: "potion" });
		press(game, "item");
		let { x } = game.hero;
		hold(game, { move: { x: -1, y: 0 } }, 0.2);
		expect(game.hero.action.kind).toBe("drink");
		expect((x - game.hero.x) / 0.2).toBeLessThan(RIDING_SPEED.drink * 1.2);
		hold(game, {}, 2);
		expect(game.hero.wounds).toBe(0);
		expect(mountOf(game).isRidden).toBe(true);
	});

	test("the stone takes both home, where the animal stays out of sight", () => {
		let game = mounted();
		Object.assign(game.progress.belt, { stones: 1, selected: "stone" });
		press(game, "item");
		expect(game.hero.action.kind).toBe("recall");
		hold(game, {}, STONE.time + 1);
		expect(game.place).not.toBe("floor");
		expect(game.hero.mount ?? null).toBeNull();
	});

	test("a spell that moves the character moves both", () => {
		let game = mounted();
		game.progress.magic.slots[0] = { spell: "blink", level: 1, uses: 0 };
		game.magic.restore(100);
		let { x } = game.hero;
		hold(game, { spells: [true] }, 0.05);
		hold(game, {}, 1);
		expect(game.hero.x).not.toBe(x);
		expect(mountOf(game)).toMatchObject({ isRidden: true, vigor: VIGOR.full });
	});
});

describe("the shield on the back", () => {
	/** Lands a blow from a side on a rider who faces right with a shield. */
	function blow(from: "behind" | "front" | "above", isStrong = false) {
		let game = mounted({ left: plainShield("shield", "iron") }, [sturdy(dummy(1, 90))]);
		Object.assign(game.hero, { facing: "right", safe: 0 });
		let { stamina } = game.hero;
		let direction = {
			behind: { x: 1, y: 0 },
			front: { x: -1, y: 0 },
			above: { x: 0, y: 1 },
		}[from];
		let landed = game.strikeHero({ power: 1, direction, strong: isStrong });
		let left = game.progress.gear.left;
		let worn = left?.type === "shield" ? 1 - left.condition : 0;
		return { landed, worn, spent: stamina - game.hero.stamina, hearts: mountOf(game).hearts };
	}

	test("stops a blow from behind, for no stamina and no heart", () => {
		let { hearts, landed, spent, worn } = blow("behind");
		expect(landed).toBe("blocked");
		expect(hearts).toBe(HEARTS);
		expect(spent).toBe(0);
		expect(worn).toBeGreaterThan(0);
	});

	test("does nothing for what comes from the front or from a side", () => {
		for (let from of ["front", "above"] as const) {
			let { hearts, landed, worn } = blow(from);
			expect(landed).not.toBe("blocked");
			expect(hearts).toBe(HEARTS - 1);
			expect(worn).toBe(0);
		}
	});

	test("lets through the blow of a strong foe, which a raised shield stops", () => {
		let { hearts, landed } = blow("behind", true);
		expect(landed).not.toBe("blocked");
		expect(hearts).toBe(HEARTS - 1);
	});

	test("wears twice as fast as in the hand", () => {
		let game = arena({ left: plainShield("shield", "iron") }, [sturdy(dummy(1, 90))]);
		hold(game, { left: true }, 0.5);
		game.strikeHero({ power: 1, direction: { x: -1, y: 0 } });
		let left = game.progress.gear.left;
		let inHand = left?.type === "shield" ? 1 - left.condition : 0;
		expect(blow("behind").worn).toBeCloseTo(inHand * 2);
	});

	test("on foot, what comes from behind goes through", () => {
		let game = arena({ left: plainShield("shield", "iron") }, [sturdy(dummy(1, 90))]);
		expect(game.strikeHero({ power: 1, direction: { x: 1, y: 0 } })).not.toBe("blocked");
	});
});

describe("its hearts", () => {
	test("a hit wounds the rider as it does on foot", () => {
		let wounds = [rider(), mounted()].map((game) => {
			game.hero.safe = 0;
			game.strikeHero({ power: 999, direction: { x: 1, y: 0 } });
			return game.hero.wounds;
		});
		expect(wounds).toEqual([1, 1]);
	});

	test("each hit that reaches the rider takes one, and with the last it runs away", () => {
		let game = mounted({}, [sturdy(dummy(1, 90))]);
		strike(game);
		expect(mountOf(game).hearts).toBe(HEARTS - 1);
		mountOf(game).hearts = 1;
		hold(game, {}, 1);
		strike(game);
		expect(mountOf(game)).toMatchObject({ isRidden: false, hasFled: true });
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("mount-fled");
		game.room.foes = [];
		hold(game, {}, 1);
		press(game, "dodge", 0.1);
		expect(mountOf(game).isRidden).toBe(false);
	});

	test("it comes back whole in the next place where nobody fights", () => {
		let game = mounted();
		Object.assign(mountOf(game), { hearts: 0, hasFled: true, isRidden: false });
		calm(game);
		expect(hold(game, {}, 0.05)).toContain("mount-back");
		expect(mountOf(game)).toMatchObject({ hearts: HEARTS, hasFled: false });
	});

	test("on foot, no hit takes any", () => {
		let game = rider({}, [sturdy(createFoe(1, "skeleton", { x: 40, y: 80 }))]);
		strike(game);
		expect(mountOf(game).hearts).toBe(HEARTS);
	});
});

describe("a trip that is saved", () => {
	/** Writes a game and opens it again, with its trip changed. */
	async function reopen(game: Game, change: (trip: Record<string, unknown>) => void) {
		let { progress, seed } = game;
		let trip = structuredClone(game.describeTrip()!);
		change(trip as unknown as Record<string, unknown>);
		let read = await readSave(
			JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip }),
		);
		if (!isSuccess(read)) throw read.error;
		return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
	}

	test("goes on in the saddle, with the same bar and hearts", async () => {
		let game = mounted();
		Object.assign(mountOf(game), { vigor: 55, hearts: 2 });
		let opened = await reopen(game, () => {});
		expect(opened.hero.mount).toMatchObject({ isRidden: true, vigor: 55, hearts: 2 });
	});

	test("opens on foot from a save written before there were animals", async () => {
		let opened = await reopen(mounted(), (trip) => delete trip["mount"]);
		expect(opened.hero.mount?.isRidden ?? false).toBe(false);
	});
});
