/**
 * What the codes of the title do to the page, from the presses of a keyboard, a gamepad and a finger.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, expect, test, vi } from "vitest";

import { Game } from "~/app/services/game/engine";
import { newProgress } from "~/app/services/game/start";
import { SPECIES } from "~/app/services/game/types";
import { readyProgress, startGame } from "~/app/test/game";

import type { MusicPlayer } from "./music-player";
import type { Play } from "./play";
import type { SoundPlayer } from "./sound-player";

import { CHEAT_CODE, GAUGE_CODE } from "./cheat-code";
import { CheatDesk } from "./cheat-desk";
import { PAD } from "./input";
import { OPTIONS_KEY } from "./options";
import { BESTIARY_ID } from "./screen";
import { Settings } from "./settings";

/** What the browser keeps. */
let kept = new Map<string, string>();
let settings: Settings;
let engine: Game;
let desk: CheatDesk;

/** Opens the page again, with what the browser kept. */
async function visit(): Promise<void> {
	let sounds = { play: vi.fn(), volume: 0 } as unknown as SoundPlayer;
	settings = new Settings(sounds, { volume: 0 } as unknown as MusicPlayer);
	engine = new Game(7, newProgress());
	desk = new CheatDesk({ engine, settings, sounds, update: vi.fn() } as unknown as Play);
	await settings.read();
}

beforeEach(async () => {
	kept.clear();
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => kept.get(key) ?? null,
		setItem: (key: string, value: string) => kept.set(key, value),
	});
	vi.stubGlobal("document", { documentElement: { lang: "" } });
	await visit();
});

test("the code of the panel shows it, the next visit still does, and the code again hides it", async () => {
	expect(settings.gauge).toBeNull();
	expect(GAUGE_CODE.map((press) => desk.hear(press)).at(-1)).toBe(true);
	expect(settings.gauge).not.toBeNull();
	expect(desk.news).toBe("shown");

	await visit();
	expect(settings.gauge).not.toBeNull();

	for (let press of GAUGE_CODE) desk.hear(press);
	expect(desk.news).toBe("hidden");
	await visit();
	expect(settings.gauge).toBeNull();
});

test("it opens no cheat and leaves the playthrough as it was", () => {
	let before = JSON.stringify(engine.progress);
	for (let press of GAUGE_CODE) desk.hear(press);

	expect(settings.tricks).toBeNull();
	expect(JSON.stringify(engine.progress)).toBe(before);
	expect(engine.progress.cheats.used).toBe(false);
	expect(Object.keys(JSON.parse(kept.get(OPTIONS_KEY)!) as object)).not.toContain("tricks");
});

test("the code of the cheats leaves the panel off", () => {
	for (let press of CHEAT_CODE) desk.hear(press);
	expect(desk.news).toBe("cheats");
	expect(settings.gauge).toBeNull();
});

test("a gamepad and a finger show it too", () => {
	let { circle, cross, down, left, right, up } = PAD;
	let buttons = [down, down, up, up, right, left, right, left, circle, cross];
	expect(buttons.map((button) => desk.hearPad(new Set([button]))).at(-1)).toBe(true);
	expect(settings.gauge).not.toBeNull();

	for (let press of [...GAUGE_CODE.slice(0, 8), "touch", "touch"] as const) desk.hear(press);
	expect(settings.gauge).toBeNull();
});

test("a full bestiary opens to be read, and the playthrough is kept", () => {
	let progress = readyProgress();
	progress.cheats.used = true;
	let game = startGame(7, progress);
	let open = vi.fn();
	let save = vi.fn();
	let play = {
		engine: game,
		playthrough: { save },
		screens: { open },
		sounds: { play: vi.fn() },
		update: vi.fn(),
	};
	new CheatDesk(play as unknown as Play).use({ kind: "bestiary" });
	expect(open).toHaveBeenCalledWith(BESTIARY_ID);
	expect(save).toHaveBeenCalled();
	expect(game.progress.bestiary.pages).toHaveLength(SPECIES.length);
});
