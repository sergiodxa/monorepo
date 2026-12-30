/**
 * The sets of equipment as the player reads them: the ones they have begun, which pieces they own and which are
 * missing, and what each does once it is worn whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { SetId, SetMember } from "~/app/services/game/sets/kinds";
import type { Progress, WeaponKind } from "~/app/services/game/types";

import { weaponOfGod } from "~/app/services/game/gifts";
import { namesKept } from "~/app/services/game/named/having";
import { piecesOf, setOf, SETS } from "~/app/services/game/sets/kinds";
import { fangOf } from "~/app/services/game/sets/reforge";
import { completeSet, wornOf } from "~/app/services/game/sets/sets";

import type { Play } from "./play";

/** A piece of a set in the list: on the character, kept somewhere at hand, or still to be found. */
export interface SetPieceLine {
	id: SetMember;
	name: string;
	state: "worn" | "owned" | "missing";
	/** The kind of the weapon a set has, as it is or as it will be found. */
	weapon: WeaponKind;
}

/** A set as the window tells it. */
export interface SetPage {
	id: SetId;
	name: string;
	/** What it does while it is worn whole. */
	gives: string;
	pieces: SetPieceLine[];
	/** How many pieces are owned, wherever they are kept. */
	count: number;
	/** Whether it is working now. */
	isOn: boolean;
}

/** The sets the character has at least one piece of, in the order of the game. */
export function setsBegun(progress: Progress): SetId[] {
	let kept = namesKept(progress);
	return SETS.filter((set) => piecesOf(set).some((piece) => kept.has(piece)));
}

/** What there is to say of a set. */
export function setPage(t: I18n["t"], progress: Progress, set: SetId): SetPage {
	let kept = namesKept(progress);
	let worn = new Set<string>(wornOf(progress.gear, set));
	let weapon = fangOf(progress)?.weapon ?? weaponOfGod(progress.god);
	let pieces = piecesOf(set).map((id): SetPieceLine => {
		let has: SetPieceLine["state"] = kept.has(id) ? "owned" : "missing";
		return { id, name: t(`items.uniques.${id}`), state: worn.has(id) ? "worn" : has, weapon };
	});
	return {
		id: set,
		name: t(`sets.names.${set}`),
		gives: t(`sets.gives.${set}`),
		pieces,
		count: pieces.filter(({ state }) => state !== "missing").length,
		isOn: completeSet(progress.gear) === set,
	};
}

/** What a piece of a set says of the rest of it in its own window; nothing for a piece that belongs to none. */
export function setNotes(t: I18n["t"], progress: Progress, unique: string | null): string[] {
	let set = setOf(unique);
	if (set === null) return [];
	let { gives, isOn, pieces } = setPage(t, progress, set);
	if (isOn) return [t("sets.on", { gives })];
	let missing = pieces.filter(({ state }) => state === "missing").map(({ name }) => name);
	return [missing.length === 0 ? t("sets.ready") : t("sets.lacks", { pieces: missing.join(", ") })];
}

/** The window of the sets on one page: whether it is open, and the one the player reads. */
export class SetBook {
	/** Whether the window is on the page. */
	isOpen = false;
	#chosen: SetId | null = null;
	#play: Play;

	/** Goes through the sets of the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The sets begun. */
	get begun(): SetId[] {
		return setsBegun(this.#play.engine.progress);
	}

	/** The set being read, which starts on the first one. */
	get chosen(): SetId | null {
		let { begun } = this;
		return begun.find((set) => set === this.#chosen) ?? begun[0] ?? null;
	}

	/** Opens the window. */
	open(): void {
		this.isOpen = true;
		this.#chosen = null;
	}

	/** Reads another set. */
	show(set: string): void {
		let next = this.begun.find((one) => one === set);
		if (next === undefined || next === this.chosen) return;
		this.#chosen = next;
		void this.#play.update();
	}

	/** Puts the window away. */
	leave(): void {
		this.isOpen = false;
		void this.#play.update();
	}
}
