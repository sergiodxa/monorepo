/**
 * Keeps the great statues of the church, which look the same in every playthrough, and has them carved
 * once for each page while the game is already on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { GodId } from "~/app/services/game/types";

import type { Picture } from "../sprite";

import { breathe } from "../breathe";
import { showPixels } from "../sprite";

import type { Delivery } from "./worker";

import { GREAT_STATUES, paintStatue } from "./statues";

/** The great statues of a page. */
export class Workshop {
	#ready = new Map<GodId, Picture>();
	/** The ones still to be carved, once somebody asked for them. */
	#left: Set<GodId> | null = null;

	/** Has every statue carved, unless they already are or are on their way. */
	open(): void {
		if (this.#left !== null) return;
		this.#left = new Set(Object.keys(GREAT_STATUES) as GodId[]);
		let started = wrap(
			() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
		);
		if (isFailure(started)) {
			void this.#carveHere();
			return;
		}
		let worker = started.data;
		worker.addEventListener("message", ({ data }: MessageEvent<Delivery>) => {
			this.#keep(data);
			if (this.#left?.size === 0) worker.terminate();
		});
		worker.addEventListener("error", () => {
			worker.terminate();
			void this.#carveHere();
		});
		worker.postMessage([...this.#left]);
	}

	/** The statue of a god turned to the aisle, or null until it is carved. */
	statue(god: GodId): Picture | null {
		return this.#ready.get(god) ?? null;
	}

	/** Carves on the page's own thread, one statue between frames, for a browser that gives no other. */
	async #carveHere(): Promise<void> {
		for (let god of this.#left ?? []) {
			await breathe();
			this.#keep({ god, pixels: paintStatue(god) });
		}
	}

	/** Keeps a statue that arrived. */
	#keep({ god, pixels }: Delivery): void {
		this.#ready.set(god, showPixels(pixels));
		this.#left?.delete(god);
	}
}
