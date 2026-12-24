/**
 * What the character stopped for in the dungeon, as the page shows it: the line of the conversation
 * being read, and why the last answer changed nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Encounter, EncounterAnswer } from "~/app/services/game/world/encounter";
import type { Line, SceneId } from "~/app/services/game/world/story";

import { SCENES } from "~/app/services/game/world/story";

import type { Play } from "./play";

/**
 * What is said in a line of a conversation. The names of the lines come from the rules, and a test
 * reads every one of them in every language.
 */
export function sceneText(t: I18n["t"], scene: SceneId, { line }: Line): string {
	return t(`story.scenes.${scene}.${line}` as "story.scenes.meeting.line-1");
}

/** What the one who went before says in a visit, by the name of the line. */
export function visitText(t: I18n["t"], line: string): string {
	return t(`story.visits.${line}` as "story.visits.visit-1");
}

/** Whether a conversation ends with the player choosing to fight or to walk away. */
export function isChoice(encounter: Encounter | null): boolean {
	return (
		encounter?.kind === "scene" && (encounter.scene === "meeting" || encounter.scene === "rematch")
	);
}

/** The encounters of one page. */
export class Encounters {
	/** The line of the conversation being read, from 0. */
	line = 0;
	/** Whether the last answer was refused for lack of coins. */
	isRefused = false;
	#play: Play;

	/** Shows what stops the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** What the game is waiting for, or null while it goes on. */
	get current(): Encounter | null {
		return this.#play.engine.encounter;
	}

	/** The lines of the conversation under way. */
	get lines(): ReadonlyArray<Line> {
		return this.current?.kind === "scene" ? SCENES[this.current.scene] : [];
	}

	/** Whether nothing is left to say in the conversation. */
	get isLastLine(): boolean {
		return this.line >= this.lines.length - 1;
	}

	/** Starts showing what the character just stopped for. */
	open(): void {
		this.line = 0;
		this.isRefused = false;
	}

	/** Reads on, and ends a conversation that has no choice after its last line. */
	next(): void {
		if (this.isLastLine) this.answer("close");
		else {
			this.line += 1;
			void this.#play.update();
		}
	}

	/** Answers, and shows what comes after it when there is something. */
	answer(answer: EncounterAnswer): void {
		let { engine, screens } = this.#play;
		let before = engine.encounter;
		engine.answerEncounter(answer);
		this.isRefused = before !== null && engine.encounter === before;
		if (!this.isRefused) this.line = 0;
		if (engine.encounter === null) screens.close(ENCOUNTER_ID);
		void this.#play.update();
	}
}

/** The dialog of an encounter. */
export const ENCOUNTER_ID = "encounter";
