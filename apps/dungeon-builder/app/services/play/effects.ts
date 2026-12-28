/**
 * The marks a moment leaves on the drawing: numbers, bursts and rings that tell what happened, where it
 * happened. They live in the time of the page, so they read the same at every pace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GameEvent, Point } from "~/app/services/game/types";

/** What a mark looks like. */
export type EffectKind = "burst" | "number" | "ring";

/** One mark, from the moment it was left. */
export interface Effect extends Point {
	kind: EffectKind;
	color: string;
	text: string;
	born: number;
	/** Milliseconds it lasts. */
	life: number;
}

/** Milliseconds a figure shines after a blow. */
export const FLASH = 110;

/** The most marks at once; the oldest leave first. */
const MOST = 60;

const COLORS = {
	bone: "#f4ead2",
	blood: "#ff7a66",
	ether: "#7ff5ec",
	gold: "#ffd46c",
	life: "#9ff08a",
	steel: "#d8dfef",
} as const;

/** The marks that are seen now. */
export class Effects {
	marks: Effect[] = [];
	/** When each figure was last hit, by its id. */
	#hits = new Map<string, number>();

	/** How white a figure shines from the last blow, from 0 to 1. */
	flashOf(id: string, now: number): number {
		let hit = this.#hits.get(id);
		return hit === undefined || now - hit > FLASH ? 0 : 1;
	}

	/** Leaves the marks of what happened. `core` is where the éter arrives. */
	show(event: GameEvent, core: Point, now: number): void {
		switch (event.type) {
			case "struck":
				this.#hits.set(event.target, now);
				if (event.damage > 0)
					this.#number(event.at, `${Math.round(event.damage)}`, COLORS.bone, now);
				break;
			case "healed":
				this.#number(event.at, `+${Math.round(event.amount)}`, COLORS.life, now);
				break;
			case "sprung":
				this.#leave("burst", event.at, event.piece === "sticky" ? COLORS.life : COLORS.steel, now);
				break;
			case "disarmed":
				this.#leave("ring", event.at, COLORS.steel, now);
				break;
			case "slain":
				this.#leave("ring", event.at, COLORS.ether, now);
				this.#leave("burst", event.at, COLORS.ether, now);
				break;
			case "fell":
				this.#leave("burst", event.at, COLORS.blood, now);
				if (event.ether > 0) this.#number(core, `+${Math.round(event.ether)}`, COLORS.ether, now);
				break;
			case "revived":
				this.#leave("ring", event.at, COLORS.gold, now);
				break;
			case "leveled":
				this.#leave("ring", event.at, COLORS.life, now);
				break;
			case "born":
				this.#leave("ring", event.at, COLORS.life, now);
				this.#leave("burst", event.at, COLORS.life, now);
				break;
			case "stole":
				this.#number(event.at, `${Math.round(event.gold)}`, COLORS.gold, now);
				break;
			case "drained":
				this.#leave("ring", event.at, COLORS.blood, now);
				this.#number(core, `−${Math.round(event.ether)}`, COLORS.blood, now);
				break;
			case "converted":
				this.#leave("ring", core, COLORS.ether, now);
				this.#number(core, `+${Math.round(event.ether)}`, COLORS.ether, now);
				break;
			case "opened":
			case "deepened":
			case "joined":
			case "climbed":
			case "entered":
			case "fleeing":
			case "ended":
			case "emptied":
				break;
		}
	}

	/** Forgets what is over. */
	tidy(now: number): void {
		this.marks = this.marks.filter(({ born, life }) => now - born < life);
		for (let [id, hit] of this.#hits) if (now - hit > FLASH) this.#hits.delete(id);
	}

	#number(at: Point, text: string, color: string, now: number): void {
		this.#leave("number", at, color, now, text);
	}

	#leave(kind: EffectKind, { x, y }: Point, color: string, now: number, text = ""): void {
		let life = kind === "number" ? 900 : 480;
		this.marks.push({ kind, x, y, color, text, born: now, life });
		if (this.marks.length > MOST) this.marks.shift();
	}
}
