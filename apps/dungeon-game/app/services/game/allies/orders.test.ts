/**
 * Tests for the orders to the allies: when a spell's button sends its ally instead of calling it, whom a
 * tap and an aim send it at, and what the ally does until the order ends, all through the steps of a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Controls, Vector } from "../types";

import { createFight, run } from "../../../test/foes";
import { NO_CONTROLS, type Game } from "../engine";
import { isAwake } from "../foes/state";
import { learnSpell } from "../magic/progress";

import type { AllyKind } from "./kinds/index";
import type { Ally } from "./state";

import { ORDERS } from "./balance";
import { bringAllies } from "./company";
import { ALLIES } from "./kinds/index";
import { allyToSend } from "./orders";
import { createAlly } from "./state";

/** A fight whose character knows the spell of a risen ally, in the first slot. */
function commanding(
	fighters: Parameters<typeof createFight>[0],
	{
		ally: at = { x: 175, y: 160 },
		kind = "warrior",
		...setting
	}: Parameters<typeof createFight>[1] & { ally?: Vector; kind?: AllyKind } = {},
): { game: Game; ally: Ally } {
	let game = createFight(fighters, setting);
	learnSpell(game.progress.magic, ALLIES[kind].spell);
	game.magic.mana = 1000;
	let ally = createAlly(kind, at);
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return { game, ally };
}

/** The button of the first spell held, with whatever else is. */
function holding(controls: Partial<Controls> = {}): { controls: Partial<Controls> } {
	return { controls: { ...controls, spells: [true, false, false] } };
}

/** Taps the button of the first spell, and answers what happened. */
function tap(game: Game): string[] {
	return [...run(game, 0.05, holding()), ...run(game, 0.02)];
}

/** Foes in two corners: one ahead of the character, and one closer behind them. */
const AHEAD = { species: "skeleton", at: { x: 160, y: 65 } } as const;
const BEHIND = { species: "skeleton", at: { x: 60, y: 170 } } as const;

describe("the button", () => {
	test("sends the ally at the foe ahead, for no mana, wait nor cast", () => {
		let { ally, game } = commanding([AHEAD, BEHIND]);
		game.magic.mana = 30;
		let { mana } = game.magic;
		let kinds = tap(game);
		expect(kinds).toContain("ally-sent");
		expect(kinds).not.toContain("ally-left");
		expect(ally.order?.foe).toBe(game.room.foes[0]);
		expect(game.magic.mana).toBeGreaterThanOrEqual(mana);
		expect(game.magic.status(0)!.cooling).toBe(0);
		expect(game.allies).toEqual([ally]);
	});

	test("sends it at the nearest when nobody is ahead", () => {
		let { ally, game } = commanding([BEHIND]);
		tap(game);
		expect(ally.order?.foe).toBe(game.room.foes[0]);
	});

	test("holding it aims, and letting go sends the ally at the foe under the aim", () => {
		let { ally, game } = commanding([AHEAD, { ...BEHIND, at: { x: 60, y: 165 } }]);
		run(game, 0.3, holding({ aim: { x: -1, y: 0 } }));
		expect(game.magic.orders.aimed?.foe).toBe(game.room.foes[1]);
		expect(ally.order).toBeNull();
		run(game, 0.02);
		expect(ally.order?.foe).toBe(game.room.foes[1]);
		expect(game.magic.orders.aimed).toBeNull();
	});

	test("an aim with nobody under it sends the ally to a spot", () => {
		let { ally, game } = commanding([AHEAD]);
		run(game, 0.3, holding({ aim: { x: 1, y: 0 } }));
		run(game, 0.02);
		expect(ally.order?.foe).toBeNull();
		expect(ally.order!.spot.x).toBeGreaterThan(game.hero.x + ORDERS.far / 2);
	});

	test("letting go back on the button calls the order off", () => {
		let { ally, game } = commanding([AHEAD]);
		run(game, 0.3, holding({ aim: { x: 1, y: 0 } }));
		run(game, 0.05, holding({ cancel: true }));
		expect(run(game, 0.05, { controls: { cancel: true } })).not.toContain("ally-sent");
		expect(ally.order).toBeNull();
	});

	test("a menu that opens calls it off too, and the button rests until it is let go", () => {
		let { ally, game } = commanding([AHEAD]);
		run(game, 0.3, holding());
		game.magic.drop();
		run(game, 0.3, holding());
		run(game, 0.05);
		expect(ally.order).toBeNull();
		expect(game.allies).toEqual([ally]);
	});

	test("the character walks on and keeps their guard while they give one", () => {
		let { game } = commanding([BEHIND]);
		let alone = createFight([BEHIND]);
		let walking = { move: { x: 1, y: 0 } };
		run(game, 0.5, holding(walking));
		run(alone, 0.5, { controls: walking });
		expect(game.hero.x).toBeCloseTo(alone.hero.x);

		let { ally, game: guarded } = commanding([AHEAD]);
		run(guarded, 0.1, { controls: { left: true } });
		run(guarded, 0.05, holding({ left: true }));
		run(guarded, 0.05, { controls: { left: true } });
		expect(guarded.hero.guard).not.toBeNull();
		expect(ally.order).not.toBeNull();
	});

	test("casts with nobody in the room", () => {
		let { ally, game } = commanding([]);
		expect(allyToSend(game, 0)).toBeNull();
		run(game, 0.05, holding());
		expect(run(game, 0.05)).toContain("ally-rose");
		expect(game.allies).not.toContain(ally);
	});

	test("casts when the ally fell, even while the button was down", () => {
		let { game } = commanding([AHEAD]);
		run(game, 0.05, holding());
		game.allies = [];
		run(game, 0.05, holding());
		expect(run(game, 0.05)).toContain("ally-rose");
	});

	test("calls again an ally about to fall when the spell is ready, and sends it when it is not", () => {
		let { ally, game } = commanding([AHEAD]);
		ally.life = ORDERS.renews - 0.01;
		game.magic.mana = 0;
		expect(allyToSend(game, 0)).toBe(ally);
		game.magic.mana = 1000;
		expect(allyToSend(game, 0)).toBeNull();
		run(game, 0.05, holding());
		expect(run(game, 0.05)).toContain("ally-rose");
		expect(game.allies[0]!.life).toBe(1);
	});

	test("casts while the only foe hides, which gives nothing away", () => {
		let { game } = commanding([AHEAD]);
		game.room.foes[0]!.mind = { hidden: true } as NonNullable<(typeof game.room.foes)[0]["mind"]>;
		expect(allyToSend(game, 0)).toBeNull();
	});

	test("leaves to the character the foes a mission wants from them", () => {
		let { game } = commanding([AHEAD], { god: "kagutsuchi" });
		game.room.foes[0]!.isMission = true;
		game.trip = { ...game.trip, attempt: { left: 1, escapes: 0 } };
		expect(allyToSend(game, 0)).toBeNull();
	});
});

describe("the ally", () => {
	test("goes past nearer foes for one far away that has noticed nobody, and stays on it", () => {
		let { ally, game } = commanding(
			[
				{ species: "skeleton", at: { x: 290, y: 60 } },
				{ species: "skeleton", at: { x: 40, y: 140 } },
			],
			{ at: { x: 40, y: 172 }, ally: { x: 60, y: 172 } },
		);
		let [far] = game.room.foes;
		expect(isAwake(far!)).toBe(false);
		ally.order = { foe: far!, spot: far!, idle: 0 };
		let targets = new Set<unknown>();
		for (let step = 0; step < 60 * 12; step++) {
			game.hero.wounds = 0;
			game.step(NO_CONTROLS);
			targets.add(ally.target);
			if (!game.room.foes.includes(far!)) break;
		}
		expect([...targets].filter((one) => one !== null)).toEqual([far]);
		expect(far!.life < 1 || far!.armor.condition < 1).toBe(true);
	});

	test("chooses by itself again once that foe falls", () => {
		let { ally, game } = commanding([AHEAD]);
		tap(game);
		game.room.foes = [];
		run(game, 0.05);
		expect(ally.order).toBeNull();
	});

	test("another order takes the place of the one before", () => {
		let { ally, game } = commanding([AHEAD, { ...BEHIND, at: { x: 60, y: 165 } }]);
		tap(game);
		run(game, 0.2, holding({ aim: { x: -1, y: 0 } }));
		run(game, 0.02);
		expect(ally.order?.foe).toBe(game.room.foes[1]);
	});

	test("waits a few seconds at a spot with nobody to fight, and comes back", () => {
		let { ally, game } = commanding([]);
		let spot = { x: 270, y: 165 };
		ally.order = { foe: null, spot, idle: 0 };
		run(game, 3);
		expect(Math.hypot(ally.x - spot.x, ally.y - spot.y)).toBeLessThan(ORDERS.arrives + 2);
		run(game, ORDERS.waits + 3);
		expect(ally.order).toBeNull();
		expect(Math.hypot(ally.x - game.hero.x, ally.y - game.hero.y)).toBeLessThan(40);
	});

	test("a spot it cannot reach ends the order too", () => {
		let { ally, game } = commanding([]);
		ally.order = { foe: null, spot: { x: 160, y: 10 }, idle: 0 };
		run(game, 3 + ORDERS.waits);
		expect(ally.order).toBeNull();
	});

	test("fights what is near the spot", () => {
		let { ally, game } = commanding([{ species: "skeleton", at: { x: 280, y: 130 } }], {
			at: { x: 40, y: 172 },
			ally: { x: 60, y: 172 },
		});
		ally.order = { foe: null, spot: { x: 260, y: 170 }, idle: 0 };
		run(game, 4, { until: () => ally.target !== null });
		expect(ally.target).toBe(game.room.foes[0]);
	});

	test("forgets the order in the next room", () => {
		let { ally, game } = commanding([AHEAD]);
		tap(game);
		bringAllies(game);
		expect(ally.order).toBeNull();
	});

	test("an order is no blow of the character's, so the count of an ally left alone goes on", () => {
		let { game } = commanding([AHEAD]);
		game.leftAlone = 3;
		tap(game);
		expect(game.leftAlone).toBeGreaterThanOrEqual(3);
	});
});
