/**
 * Improving the item chosen in the inventory with gems: the property the player is thinking of, and
 * spending the gems once they say so.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Improvement } from "~/app/services/game/gems";
import type { Equipment, Property } from "~/app/services/game/types";

import { improvementOf } from "~/app/services/game/gems";
import { isEquipment } from "~/app/services/game/items";

import type { Play } from "./play";

/** The gems at work in one page. */
export class Improving {
	/** The property the question is about, by its place in the offer; null when only the floor changes. */
	#picked: number | null = null;
	/** The piece that was just improved, which its window tells about until another is chosen. */
	#done: { id: string; text: () => string } | null = null;
	#play: Play;

	/** Improves the things of the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The piece chosen and what gems would do to it, or null when they would do nothing. */
	get offer(): { item: Equipment; step: Improvement } | null {
		let { belongings, engine } = this.#play;
		let item = belongings.chosen;
		if (item === null || !isEquipment(item)) return null;
		let step = improvementOf(engine.seed, engine.progress, item);
		return step === null ? null : { item, step };
	}

	/** The property the question is about, or null. */
	get pick(): Property | null {
		return this.#picked === null ? null : (this.offer?.step.choices[this.#picked] ?? null);
	}

	/** What the window of the piece tells about its last improvement; empty for any other one. */
	get says(): string {
		return this.#done !== null && this.#done.id === this.#play.belongings.chosen?.id
			? this.#done.text()
			: "";
	}

	/** Starts over with nothing picked, answering whether there is a property to pick. */
	start(): boolean {
		this.#picked = null;
		return (this.offer?.step.choices.length ?? 0) > 0;
	}

	/** Forgets what was said about the last piece. */
	forget(): void {
		this.#done = null;
	}

	/** Thinks of one of the properties offered. */
	consider(index: number): void {
		this.#picked = index;
	}

	/** Spends the gems, and keeps the playthrough unless the character is on a trip. */
	spend(): void {
		let { engine, playthrough, sounds } = this.#play;
		let { offer, pick } = this;
		if (offer === null) return;
		let { item, step } = offer;
		let isStep = step.choices.length > 0;
		let done = engine.improve(item.id, pick?.effect ?? null);
		this.#picked = null;
		if (isFailure(done)) {
			sounds.play("refuse", 0.5);
			return;
		}
		sounds.play("ready", 0.7);
		if (engine.place !== "floor") playthrough.save();
		this.#done = {
			id: item.id,
			text: () => {
				let { t } = this.#play;
				let rarity = t(`items.rarities.${step.rarity}`);
				return isStep
					? t("gems.improved", { rarity, floor: step.level })
					: t("gems.updated", { floor: step.level });
			},
		};
	}
}
