/**
 * The life of a playthrough: how a new one starts, with one life or with the Guild's rescue and in
 * which dungeon, and how one with a single life ends for good.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { systemSeed } from "@sdxc/random";

import type { Game } from "~/app/services/game/engine";
import type { WorldProgress } from "~/app/services/game/world/types";

import { endRun } from "~/app/services/game/world/cemetery";
import { departedFrom } from "~/app/services/game/world/memorial";
import { newWorld } from "~/app/services/game/world/memory";

import type { Play } from "./play";

import { keepGraveyard, remainsOf, visitGraveyard } from "./graveyard";
import { keepOnMemorial } from "./memorial";

/** The dialog that chooses how a new playthrough is lived. */
export const RUN_ID = "run-setup";

/** How many dungeons a new playthrough draws from, so the number of one is easy to tell a friend. */
const DUNGEONS = 1_000_000;

/** Where the last whole turn of the dungeons ends among the seeds, so each has as many seeds. */
const EVEN_SEEDS = 2 ** 32 - (2 ** 32 % DUNGEONS);

/** The largest number of a dungeon, which playthroughs from before the short ones may have. */
const LARGEST = 2 ** 32 - 1;

/** The most digits the number of a dungeon has. */
export const NUMBER_LENGTH = String(LARGEST).length;

/** Which dungeon a playthrough starts in: any, the one of the playthrough before, or one by its number. */
export type DungeonChoice = "any" | "last" | "number";

/** What the player chose for a new playthrough. */
export interface RunChoice {
	isHardcore: boolean;
	dungeon: DungeonChoice;
	/** What is written in the field of the number, with only its digits. */
	number: string;
	/** Whether one with a single life starts without the lessons about the controls. */
	skips: boolean;
}

/** What a new playthrough starts from. */
export interface NewRun {
	seed: number;
	world: WorldProgress;
	/** Whether the player already knows the controls. */
	skips: boolean;
}

/** What the page tells about a life that ended. */
export interface Ending {
	seed: number;
	floor: number;
	day: number;
	/** Whether the browser kept the grave, which the next character in that dungeon finds. */
	hasGrave: boolean;
}

/** A choice before the player touches it: the rescue, and any dungeon. */
const UNTOUCHED: RunChoice = { isHardcore: false, dungeon: "any", number: "", skips: false };

/** A name no other playthrough has, which is how one that ended is told from the rest. */
function nameRun(): string {
	return [systemSeed(), systemSeed()].map((part) => part.toString(36)).join("-");
}

/** Draws a dungeon, every one as likely as the rest. */
function drawDungeon(): number {
	let seed = systemSeed();
	while (seed >= EVEN_SEEDS) seed = systemSeed();
	return seed % DUNGEONS;
}

/** The number of a dungeon as it was written, or null when it is empty or too large. */
export function readNumber(text: string): number | null {
	let digits = text.replaceAll(/\D/g, "");
	if (digits === "") return null;
	let number = Number(digits);
	return number > LARGEST ? null : number;
}

/** The choice with one of its fields changed, by the name and the value of the control. */
export function pickRun(choice: RunChoice, name: string, value: string): RunChoice {
	switch (name) {
		case "life":
			return { ...choice, isHardcore: value === "one" };
		case "dungeon":
			return { ...choice, dungeon: value as DungeonChoice };
		case "number":
			return { ...choice, dungeon: "number", number: value.replaceAll(/\D/g, "") };
		case "skip":
			return { ...choice, skips: value === "true" };
		default:
			return choice;
	}
}

/** Whether the only life of the playthrough ended, with the character still where they fell. */
export function isOver({ hero, progress }: Game): boolean {
	return progress.world?.hardcore === true && hero.action.kind === "fallen";
}

/** The life of the playthrough on one page. */
export class Run {
	/** What the player is choosing for a new playthrough, or null while they are not. */
	choice: RunChoice | null = null;
	/** The dungeon of the playthrough played last, which the next one can go back to. */
	last: number | null = null;
	/** The life that ended, while the page tells it. */
	ending: Ending | null = null;
	/** Whether the player tried to begin before saying which dungeon. */
	isAsked = false;
	#play: Play;

	/** Follows the playthroughs of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/**
	 * Starts choosing, offering the dungeon of the playthrough played last, which a grave still knows after
	 * its only life ended and the page is opened again.
	 */
	choose(): void {
		let { engine, playthrough } = this.#play;
		if (playthrough.hasSave) this.last ??= engine.seed;
		this.choice = UNTOUCHED;
		this.isAsked = false;
		if (this.last === null) void this.#recall();
	}

	/** Changes one of the choices. */
	change(name: string, value: string): void {
		if (this.choice === null) return;
		this.choice = pickRun(this.choice, name, value);
		void this.#play.update();
	}

	/** Whether what is chosen says which dungeon to start in. */
	get isReady(): boolean {
		return this.choice?.dungeon !== "number" || readNumber(this.choice.number) !== null;
	}

	/** Asks for the dungeon when it is missing, answering whether the playthrough can begin. */
	check(): boolean {
		this.isAsked = !this.isReady;
		if (this.isAsked) void this.#play.update();
		return !this.isAsked;
	}

	/** Goes back to the character, with nothing chosen. */
	forget(): void {
		this.choice = null;
	}

	/** The start of the playthrough chosen, with the grave its dungeon may hold. */
	async create(): Promise<NewRun> {
		let { dungeon, isHardcore: hardcore, number, skips } = this.choice ?? UNTOUCHED;
		let chosen = { any: null, last: this.last, number: readNumber(number) }[dungeon];
		let seed = chosen ?? drawDungeon();
		let cemetery = await visitGraveyard();
		this.choice = null;
		let world = newWorld({ seed, run: nameRun(), hardcore, cemetery });
		return { seed, world, skips: hardcore && skips };
	}

	/**
	 * Ends the only life of the character. The grave and the memorial are written before the save is erased, so closing
	 * the page in between still leaves a playthrough that never opens again.
	 */
	async end(): Promise<void> {
		let { engine, playthrough } = this.#play;
		let { floor, progress, seed } = engine;
		let { world } = progress;
		if (world === undefined || world.over || !isOver(engine)) return;
		progress.world = { ...world, over: true };
		this.last = seed;
		this.ending = { seed, floor, day: progress.day, hasGrave: false };
		let departed = departedFrom(engine, playthrough.look);
		let cemetery = await visitGraveyard();
		let ended = endRun(world, cemetery, remainsOf(engine));
		this.ending = { ...this.ending, hasGrave: keepGraveyard(ended.cemetery) };
		keepOnMemorial(departed, cemetery.graves);
		playthrough.erase();
		void this.#play.update();
	}

	/** Offers the dungeon of the last grave, while no other has been played on this page. */
	async #recall(): Promise<void> {
		let { graves } = await visitGraveyard();
		this.last ??= graves.at(-1)?.seed ?? null;
		if (this.last !== null) void this.#play.update();
	}

	/** Stops telling the life that ended. */
	close(): void {
		this.ending = null;
	}
}
