/**
 * Draws the character in other clothes. Drawing takes a moment and the player may change their mind
 * meanwhile, so only the last change asked for ever arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Wardrobe } from "~/resources/art/artwork";

/** Where every change of clothes of a page goes through. */
export class Dresser {
	#turn = 0;

	/** The drawings, or null when they failed or another change came after this one. */
	async dress(draw: () => Promise<Wardrobe>): Promise<Wardrobe | null> {
		let turn = ++this.#turn;
		let dressed = await wrap(draw);
		return turn !== this.#turn || isFailure(dressed) ? null : dressed.data;
	}
}
