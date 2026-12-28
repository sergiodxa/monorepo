/**
 * Keeps the great statues, which look the same in every playthrough, and has them carved
 * once for each page while the game is already on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import { STYLE_ORDER } from "~/app/services/game/fighting-styles";

import type { Picture } from "../sprite";

import { breathe } from "../breathe";
import { showPixels } from "../sprite";

import type { StatueId } from "./statues";
import type { Delivery } from "./worker";

import { paintStatue } from "./statues";

/** The great statues of a page. */
export class Workshop {
	#ready = new Map<StatueId, Picture>();
	/** The ones still to be carved, once somebody asked for them. */
	#left: Set<StatueId> | null = null;
	/** Whoever waits to draw the ones on their way. */
	#watchers = new Set<() => void>();

	/** Has every statue carved, in the order the player gets to them, unless they already are or are on their way. */
	open(): void {
		if (this.#left !== null) return;
		this.#left = new Set([...STYLE_ORDER, "faceless"]);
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

	/** A statue, or null until it is carved. */
	statue(id: StatueId): Picture | null {
		return this.#ready.get(id) ?? null;
	}

	/** Calls back after each statue that arrives, until the signal ends it. */
	watch(arrived: () => void, signal: AbortSignal): void {
		this.#watchers.add(arrived);
		signal.addEventListener("abort", () => this.#watchers.delete(arrived));
	}

	/** Carves on the page's own thread, one statue between frames, for a browser that gives no other. */
	async #carveHere(): Promise<void> {
		for (let id of this.#left ?? []) {
			await breathe();
			this.#keep({ id, pixels: paintStatue(id) });
		}
	}

	/** Keeps a statue that arrived. */
	#keep({ id, pixels }: Delivery): void {
		this.#ready.set(id, showPixels(pixels));
		this.#left?.delete(id);
		for (let arrived of this.#watchers) arrived();
	}
}
