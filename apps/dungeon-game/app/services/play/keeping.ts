/**
 * Asks the browser to keep the games for good. By itself it may clear the data of a page nobody opened in
 * a while, or when the device runs out of room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess, wrap } from "@sdxc/result";

/** The question of one page. */
export class Keeping {
	/** Whether this page already asked. Some browsers put the question to the player, who hears it once. */
	#hasAsked = false;

	/**
	 * Asks once, as soon as there is a game worth keeping: one the player came back to, saved by hand or
	 * moved. Browsers without the question, and ones that already keep the games, are left alone.
	 */
	async ask(): Promise<void> {
		if (this.#hasAsked) return;
		this.#hasAsked = true;
		await wrap(async () => {
			let { storage } = navigator;
			if (storage?.persist === undefined) return;
			let kept = await wrap(() => storage.persisted());
			if (!isSuccess(kept) || !kept.data) await storage.persist();
		});
	}
}
