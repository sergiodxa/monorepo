/**
 * The notice board under way: a press only asks, the answer is done once, and whatever keeps somebody
 * from being hired is said without touching the coins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, expect, test, vi } from "vitest";

import { offersToday } from "~/app/services/game/companions/hiring";
import { Game } from "~/app/services/game/engine";
import { readyProgress } from "~/app/test/game";

import type { Play } from "./play";

import { HiringDesk } from "./hiring-desk";
import { translatorFor } from "./language";

const save = vi.fn();
const play = vi.fn();

vi.mock("./focus", () => ({ pointAt: () => {} }));

let engine: Game;
let desk: HiringDesk;

beforeEach(() => {
	save.mockClear();
	play.mockClear();
	let progress = { ...readyProgress(), deepest: 12, coins: 5000, day: 3 };
	progress.jobs.depth = 12;
	engine = new Game(7, progress);
	engine.place = "interior";
	engine.building = "guild";
	engine.isAtBoard = true;
	let page: unknown = {
		engine,
		t: translatorFor("es"),
		update: () => Promise.resolve(),
		sounds: { play },
		playthrough: { save },
	};
	desk = new HiringDesk(page as Play);
	desk.open();
});

test("pressing a paper asks, and only the answer hires, once", () => {
	let { price, who } = desk.offers[0]!;
	expect(desk.press(who)).toBe(true);
	expect(desk.question?.title).toContain("¿Contratar a");
	expect(engine.progress.coins).toBe(5000);

	desk.confirm();
	desk.confirm();
	expect(engine.progress.coins).toBe(5000 - price);
	expect(engine.progress.company.hired).toHaveLength(1);
	expect(save).toHaveBeenCalledTimes(1);
	expect(desk.question).toBeNull();
});

test("pressing somebody hired asks before letting them go, and gives the advance back", () => {
	let { who } = desk.offers[0]!;
	desk.press(who);
	desk.confirm();
	expect(desk.press(who)).toBe(true);
	expect(desk.question?.title).toContain("¿Dejar ir a");
	expect(engine.progress.company.hired).toHaveLength(1);

	desk.confirm();
	expect(engine.progress.company.hired).toHaveLength(0);
	expect(engine.progress.coins).toBe(5000);
});

test("without the coins it says how many are missing", () => {
	let { price, who } = desk.offers[0]!;
	engine.progress.coins = price - 7;
	expect(desk.press(who)).toBe(false);
	expect(desk.says()).toBe("Te faltan 7 monedas para el adelanto.");
	expect(desk.question).toBeNull();
	expect(play).toHaveBeenCalledWith("refuse", expect.any(Number));
});

test("with nobody else to take it says so, and what makes room", () => {
	engine.progress.reputation = 0;
	desk.press(desk.offers[0]!.who);
	desk.confirm();
	let other = offersToday(engine).find(({ isHired }) => !isHired)!;
	expect(desk.press(other.who)).toBe(false);
	expect(desk.says()).toContain("Con mejor nombre");
});

test("stepping away closes the board and forgets the question", () => {
	desk.press(desk.offers[0]!.who);
	desk.leave();
	desk.confirm();
	expect(engine.isAtBoard).toBe(false);
	expect(engine.progress.company.hired).toHaveLength(0);
});
