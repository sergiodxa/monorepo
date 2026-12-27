/**
 * What the page does with the codes of the title: hears the one that opens the cheats, keeps what the
 * player is choosing in their menu, asks once before the first one marks the playthrough, and hears the
 * one that shows how well the game runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cheat } from "~/app/services/game/cheats/cheats";
import type { SpellId } from "~/app/services/game/magic/spells";

import { DEEPEST, SPELL_LEVEL } from "~/app/services/game/cheats/balance";
import { SPELLS } from "~/app/services/game/magic/spells";

import type { CodePress } from "./cheat-code";
import type { Play } from "./play";

import { CheatCode, GAUGE_CODE } from "./cheat-code";
import { FEAT_ID, PAUSE_ID, SKILL_ID } from "./screen";

/** The menu of the cheats. */
export const CHEATS_ID = "cheats-menu";

/** The question before the first cheat of a playthrough. */
export const MARK_ID = "cheats-mark";

/** The windows that open over the menu, one for each cheat that needs to know more. */
export const CHEAT_WINDOWS = {
	floor: "cheats-floor",
	growth: "cheats-growth",
	god: "cheats-god",
	spells: "cheats-spells",
} as const;

/** The cheats of one page. */
export class CheatDesk {
	readonly #play: Play;
	readonly #code = new CheatCode();
	readonly #gaugeCode = new CheatCode(GAUGE_CODE);
	/** The cheat that waits for the answer of the question. */
	#waiting: Cheat | null = null;
	#floor: number | null = null;
	/** The spell to learn, and at which level. */
	spell: SpellId = SPELLS[0];
	level = 1;
	/** What the last code entered did, for the title to say it. */
	news: "cheats" | "shown" | "hidden" | null = null;

	/** Serves the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The floor to go to, from the deepest one reached until the player picks another. */
	get floor(): number {
		return this.#floor ?? Math.max(1, this.#play.engine.progress.deepest);
	}

	/** Hears a press on the title, answering whether it ended one of the sequences. */
	hear(press: CodePress | null): boolean {
		let isGauge = this.#flips(this.#gaugeCode.hear(press));
		return this.#opens(this.#code.hear(press)) || isGauge;
	}

	/** Hears the gamepad on the title, answering whether it ended one of the sequences. */
	hearPad(moves: ReadonlySet<number>): boolean {
		let isGauge = this.#flips(this.#gaugeCode.hearPad(moves));
		return this.#opens(this.#code.hearPad(moves)) || isGauge;
	}

	/** Shows the panel of how well the game runs, or hides it. The playthrough knows nothing of it. */
	#flips(isWhole: boolean): boolean {
		if (!isWhole) return false;
		let { settings, sounds } = this.#play;
		this.news = settings.flipGauge() ? "shown" : "hidden";
		sounds.play("secret", 0.6);
		void this.#play.update();
		return true;
	}

	/** Opens the cheats on this device when the sequence is whole. */
	#opens(isWhole: boolean): boolean {
		if (!isWhole) return false;
		let { settings, sounds } = this.#play;
		settings.unlockTricks();
		sounds.play("secret", 0.6);
		this.news = "cheats";
		void this.#play.update();
		return true;
	}

	/** Moves the floor to go to by some floors. */
	moveFloor(by: number): void {
		this.pickFloor(this.floor + by);
	}

	/** Picks the floor to go to. */
	pickFloor(floor: number): void {
		this.#floor = Math.min(DEEPEST, Math.max(1, floor));
		void this.#play.update();
	}

	/** Picks the spell to learn. */
	pickSpell(spell: SpellId): void {
		this.spell = spell;
		void this.#play.update();
	}

	/** Moves the level the spell is learned at. */
	moveLevel(by: number): void {
		this.level = Math.min(SPELL_LEVEL, Math.max(1, this.level + by));
		void this.#play.update();
	}

	/** Uses a cheat, after a question when it would be the first one of the playthrough. */
	use(cheat: Cheat): void {
		let { engine, screens } = this.#play;
		if (engine.progress.cheats.used) {
			this.#apply(cheat);
			return;
		}
		this.#waiting = cheat;
		screens.show(MARK_ID);
	}

	/** Takes the yes of the question, and uses the cheat that waited for it. */
	accept(): void {
		let cheat = this.#waiting;
		this.#waiting = null;
		this.#play.screens.close(MARK_ID);
		if (cheat !== null) this.#apply(cheat);
	}

	/**
	 * Uses a cheat. Going to a floor and meeting another god go back to the game, a new level opens the
	 * choice of its skill, and the playthrough is kept at once anywhere it can be kept.
	 */
	#apply(cheat: Cheat): void {
		let { engine, playthrough, screens, sounds } = this.#play;
		if (engine.cheat(cheat) !== null) return;
		sounds.play("ready", 0.4);
		if (engine.place !== "floor") playthrough.save();
		if (cheat.kind === "floor" || cheat.kind === "god") {
			for (let id of [...Object.values(CHEAT_WINDOWS), CHEATS_ID, PAUSE_ID]) screens.close(id);
		}
		if (cheat.kind === "level" && engine.prayer !== null) {
			void screens.open(engine.prayer.step === "feat" ? FEAT_ID : SKILL_ID);
		} else void this.#play.update();
	}
}
