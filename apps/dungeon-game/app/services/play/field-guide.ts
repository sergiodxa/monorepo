/**
 * The bestiary while it is open: the part in front, the kind whose page shows, and going from anything that
 * names a foe to its page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "~/app/services/game/types";

import { SPECIES } from "~/app/services/game/types";

import type { Play } from "./play";

/** The parts of the bestiary. */
export const GUIDE_PARTS = ["kinds", "named"] as const;

/** One of those. */
export type GuidePart = (typeof GUIDE_PARTS)[number];

/** The species a button is about, or null for one about none. */
export function speciesOf({ dataset: { species } }: HTMLElement): FoeSpecies | null {
	return SPECIES.find((one) => one === species) ?? null;
}

/** The bestiary of one page. */
export class FieldGuide {
	/** Whether the bestiary is on the page. */
	isOpen = false;
	part: GuidePart = "kinds";
	/** The kind whose page shows, or null before any was looked at. */
	chosen: FoeSpecies | null = null;
	#play: Play;

	/** Reads what the playthrough of a page knows. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Gets it ready, on the kinds, with the last page read still in front. */
	open(): void {
		this.isOpen = true;
		this.part = "kinds";
		this.chosen ??= this.#play.engine.progress.bestiary.pages.at(-1)?.species ?? null;
	}

	/** Puts it away. */
	leave(): void {
		this.isOpen = false;
		void this.#play.update();
	}

	/** Shows the page of a kind. */
	async choose(species: FoeSpecies): Promise<void> {
		if (this.chosen === species) return;
		this.chosen = species;
		await this.#play.update();
	}

	/** Changes the part in front. */
	async turnTo(name: string): Promise<void> {
		let part = GUIDE_PARTS.find((one) => one === name);
		if (part === undefined) return;
		this.part = part;
		await this.#play.update();
	}
}
