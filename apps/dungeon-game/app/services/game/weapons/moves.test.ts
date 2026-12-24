/**
 * The chain, the finisher and the charged attack of every weapon, played through the buttons in a
 * room: how many hits each has, what its last one does, and how two weapons mix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Gear, HeroAction, WeaponKind } from "../types";

import { arena, CENTER, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { HURT, SPIN, STAMINA_COST, SWINGS } from "../balance";
import { plainShield } from "../gear";

import { blowOf } from "./hands";
import { MOVES } from "./moves";

/** Every weapon that strikes, with the hits of its chain. */
const CHAINS = [
	["dagger", 5],
	["short-sword", 4],
	["long-sword", 3],
	["heavy-sword", 2],
	["hammer", 2],
	["spear", 3],
	["cestus", 6],
] as const satisfies ReadonlyArray<readonly [WeaponKind, number]>;

/** Puts the character about to play a step of their weapon's chain, with nothing hit before. */
function ready(game: Game, step: number): void {
	game.hero.chain = { step, off: 0, time: 9 };
}

/** The hits played while a hand's button is pressed over and over: the hand and the step of each. */
function played(game: Game, buttons: ReadonlyArray<"attack" | "block">): string[] {
	let hits: string[] = [];
	let last: HeroAction | null = null;
	for (let i = 0; i < 600 && hits.length < buttons.length; i++) {
		let button = buttons[hits.length]!;
		game.hero.stamina = 100;
		hold(game, i % 2 === 0 ? { [button]: true } : {}, 0.01);
		let { action } = game.hero;
		if (action.kind !== "swing" || action === last) continue;
		last = action;
		hits.push(`${action.hand} ${action.weapon} ${action.step}`);
	}
	return hits;
}

describe.each(CHAINS)("%s", (kind, hits) => {
	test(`chains ${hits} hits and starts over`, () => {
		let game = arena({ main: weapon(kind) });
		let presses = Array.from({ length: hits + 1 }, () => "attack" as const);

		expect(played(game, presses).map((hit) => Number(hit.split(" ")[2]))).toEqual([
			...Array.from({ length: hits }, (_, step) => step),
			0,
		]);
	});

	test("its finisher hits harder than the rest", () => {
		let powers = MOVES[kind].chain.map((blow) => blow.power);

		expect(powers.at(-1)).toBeGreaterThan(Math.max(...powers.slice(0, -1)));
	});

	test("a whole chain fells a skeleton", () => {
		let game = arena({ main: weapon(kind) }, [dummy(1, 17)]);
		for (let i = 0; i < 60 && game.room.foes.length > 0; i++) press(game, "attack", 0.03);

		expect(game.room.foes).toEqual([]);
		expect(game.hero.combo.hits).toBeLessThanOrEqual(hits);
	});

	test("holding the button charges an attack that lands when it is released", () => {
		let foe = sturdy(dummy(1, 17));
		let game = arena({ main: weapon(kind) }, [foe]);
		let events = hold(game, { attack: true }, MOVES[kind].chain[0]!.time + 0.05);
		expect(game.hero.action).toMatchObject({ kind: "charge", weapon: kind });
		events = hold(game, { attack: true }, MOVES[kind].charged.hold + 0.1);
		expect(events).toContain("charged");
		foe.x = CENTER.x + 20;

		game.hero.combo.hits = 0;
		expect(hold(game, {}, MOVES[kind].charged.time)).toContain("spin");
		expect(game.hero.combo.hits).toBe(1);
	});
});

describe("finishers", () => {
	test("the dagger's gets through armor that stops the same power", () => {
		let foe = dummy(1, 18);
		let power = MOVES.dagger.chain.at(-1)!.power;
		foe.armor = { protection: power * 1.2, condition: 1 };
		let game = arena({ main: weapon("dagger") }, [foe]);
		ready(game, 4);

		expect(press(game, "attack", 0.3)).toContain("fell");
	});

	test("the short sword's carries the character forward", () => {
		let distance = (step: number) => {
			let game = arena({ main: weapon("short-sword") });
			ready(game, step);
			press(game, "attack", 0.4);
			return game.hero.x - CENTER.x;
		};

		expect(distance(3)).toBeGreaterThan(distance(0) * 3);
	});

	test("the long sword's is wide enough for foes at both sides", () => {
		let foes = [sturdy(dummy(1, 8, 20)), sturdy(dummy(2, 8, -20))];
		let game = arena({ main: weapon("long-sword") }, foes);
		ready(game, 2);
		press(game, "attack", 0.4);

		expect(game.hero.combo.hits).toBe(2);
	});

	test("the heavy sword's hits all around", () => {
		let foes = [
			[22, 0],
			[-22, 0],
			[0, 24],
			[0, -24],
		].map(([x, y], i) => sturdy(dummy(i, x!, y)));
		let game = arena({ main: weapon("heavy-sword") }, foes);
		ready(game, 1);
		press(game, "attack", 0.7);

		expect(game.hero.combo.hits).toBe(4);
	});

	test("the hammer's leaves a foe open for much longer than a sword", () => {
		let foe = sturdy(dummy(1, 18));
		foe.action = { kind: "rest", time: 0, length: 9 };
		let game = arena({ main: weapon("hammer") }, [foe]);
		ready(game, 1);
		press(game, "attack", 0.5);

		let { action } = game.room.foes[0]!;
		expect(action.kind === "stagger" ? action.length : 0).toBeGreaterThan(HURT.foe * 3);
	});

	test("the spear's goes through everyone in its line, and its first hits stop in one", () => {
		let line = () => [sturdy(dummy(1, 20)), sturdy(dummy(2, 38)), sturdy(dummy(3, 30, 22))];
		let hits = (step: number) => {
			let game = arena({ main: weapon("spear") }, line());
			ready(game, step);
			press(game, "attack", 0.5);
			return game.hero.combo.hits;
		};

		expect(hits(0)).toBe(1);
		expect(hits(2)).toBe(2);
	});

	test("the spear points at a foe a little to one side", () => {
		let game = arena({ main: weapon("spear") }, [sturdy(dummy(1, 26, 18))]);
		press(game, "attack", 0.3);

		expect(game.hero.combo.hits).toBe(1);
	});

	test("the cestus' pushes a foe away", () => {
		let pushed = (step: number) => {
			let foe = sturdy(dummy(1, 15));
			let game = arena({ main: weapon("cestus") }, [foe]);
			ready(game, step);
			press(game, "attack", 0.5);
			return foe.x - CENTER.x - 15;
		};

		expect(pushed(5)).toBeGreaterThan(pushed(0) * 4);
	});
});

describe("the long sword", () => {
	test("keeps its times, its powers and its reach", () => {
		let { chain, charged, heavy } = MOVES["long-sword"];

		expect(heavy).toBeNull();
		expect(chain).toHaveLength(SWINGS.length);
		for (let [step, blow] of chain.entries()) {
			expect(blow).toMatchObject({ ...SWINGS[step], cost: STAMINA_COST.swing });
		}
		expect(charged).toMatchObject({ ...SPIN, arc: Math.PI, cost: STAMINA_COST.spin });
	});
});

describe("two hands", () => {
	test.each(["heavy-sword", "hammer", "cestus"] as const)(
		"%s hits harder and slower on L1",
		(kind) => {
			let blow = (button: "attack" | "block") => {
				let game = arena({ main: weapon(kind) });
				hold(game, { [button]: true }, 0.03);
				let { action } = game.hero;
				return action.kind === "swing" ? blowOf(action)! : null;
			};

			expect(blow("block")!.power).toBeGreaterThan(blow("attack")!.power);
			expect(blow("block")!.time).toBeGreaterThan(blow("attack")!.time);
		},
	);

	test("a quick hit goes on into a heavy finisher", () => {
		let game = arena({ main: weapon("heavy-sword") });

		expect(played(game, ["attack", "block", "attack"])).toEqual([
			"main heavy-sword 0",
			"off heavy-sword 1",
			"main heavy-sword 0",
		]);
	});

	test("two short weapons take turns in one longer chain", () => {
		let gear: Partial<Gear> = {
			main: weapon("short-sword"),
			off: weapon("dagger", "off"),
		};
		let hits = played(arena(gear), [
			"attack",
			"block",
			"attack",
			"block",
			"attack",
			"block",
			"attack",
			"block",
		]);

		expect(hits).toEqual([
			"main short-sword 0",
			"off dagger 0",
			"main short-sword 1",
			"off dagger 1",
			"main short-sword 2",
			"off dagger 2",
			"main short-sword 3",
			"off dagger 0",
		]);
	});

	test("the off hand's button does nothing when it is empty beside a weapon for one hand", () => {
		let game = arena({ main: weapon("spear") });

		expect(press(game, "block", 0.2)).toEqual([]);
		expect(game.hero.action.kind).toBe("free");
	});

	test("each hand wears its own weapon", () => {
		let gear = { main: weapon("short-sword"), off: weapon("dagger", "off") };
		let game = arena(gear, [sturdy(dummy(1, 17))]);
		press(game, "block", 0.2);

		expect(gear.off.condition).toBeLessThan(1);
		expect(gear.main.condition).toBe(1);
	});

	test("a shield is raised for as long as it is held, and strikes nobody", () => {
		let game = arena({ main: weapon("spear"), off: plainShield("shield", "wood") });
		hold(game, { block: true }, 0.3);

		expect(game.hero.guard).toBeGreaterThan(0.2);
		expect(game.hero.action.kind).toBe("free");
	});
});

test("bare fists box like the cestus, with much less power", () => {
	let hurt = (main: Gear["main"]) => {
		let foe = sturdy(dummy(1, 15));
		let game = arena({ main }, [foe]);
		press(game, "attack", 0.2);
		return 1 - foe.armor.condition;
	};

	expect(MOVES.fists).toEqual(MOVES.cestus);
	expect(hurt(null)).toBeLessThan(hurt(weapon("cestus")));
});
