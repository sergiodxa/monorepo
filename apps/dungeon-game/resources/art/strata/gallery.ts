/**
 * Keeps the strata that are ready to draw, and has the next ones painted before the character gets to
 * them. They depend on no playthrough, so the ones already seen stay for as long as the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Picture } from "../sprite";
import type { Stone } from "../tiamat/door";

import { Tilesheet } from "../room";
import { showPixels } from "../sprite";

import type { PaintedGrounds } from "./grounds/lay";
import type { PaintedGlow, PaintedStratum, StratumLook } from "./paint";
import type { StratumLight } from "./stratum";
import type { Ways } from "./ways";
import type { Delivery, Order } from "./worker";

import { paintStratum } from "./paint";

/** A light of a stratum, ready to draw. */
export interface GlowPictures {
	/** What it opens in the dark. */
	reach: Picture;
	/** The color it leaves over what it lights. */
	glow: Picture;
	/** How fast it breathes, in turns a second. */
	pace: number;
}

/** A stratum ready to draw. */
export interface StratumPictures {
	sheet: Tilesheet;
	night: StratumLight["night"];
	vein: GlowPictures;
	floor: GlowPictures | null;
	/** Its stairs and its passage. */
	ways: Readonly<Record<keyof Ways, Picture>>;
	/** The other grounds of its style as numbers, or null when its rooms only have the usual floor. */
	grounds: PaintedGrounds | null;
	/** The stone of its walls, for what is built into them. */
	stone: Stone;
	/** What lies over its floor and its far wall, or null in any place but the lair and the dens. */
	carpet: Picture | null;
}

/** Makes the pictures of a light. */
function showGlow({ glow, pace, reach }: PaintedGlow): GlowPictures {
	return { glow: showPixels(glow), reach: showPixels(reach), pace };
}

/** Makes the pictures of a stratum from its numbers, which takes a few milliseconds. */
function showStratum({
	carpet,
	floor,
	grounds,
	night,
	sheet,
	stone,
	vein,
	ways,
}: PaintedStratum): StratumPictures {
	return {
		sheet: Tilesheet.from(sheet),
		grounds,
		night,
		stone,
		carpet: carpet === null ? null : showPixels(carpet),
		vein: showGlow(vein),
		floor: floor === null ? null : showGlow(floor),
		ways: {
			stairsUp: showPixels(ways.stairsUp),
			stairsDown: showPixels(ways.stairsDown),
			passage: showPixels(ways.passage),
		},
	};
}

/** The strata of the page. */
export class Gallery {
	#ready = new Map<string, StratumPictures>();
	#asked = new Map<string, StratumLook>();
	#worker: Worker | null = null;

	/** A stratum, or null while it is being painted; asking for it has it painted. */
	find(look: StratumLook): StratumPictures | null {
		let name = Object.values(look).join("/");
		let ready = this.#ready.get(name);
		if (ready !== undefined) return ready;
		if (this.#asked.has(name)) return null;
		this.#asked.set(name, look);
		this.#worker ??= this.#hire();
		if (this.#worker === null) void this.#paintHere(name, look);
		else this.#worker.postMessage({ name, look } satisfies Order);
		return null;
	}

	/** Paints on the page's own thread, for a browser that gives no other. */
	async #paintHere(name: string, look: StratumLook): Promise<void> {
		this.#keep({ name, painted: await paintStratum(look) });
	}

	/** Starts the thread, which ends once it has nothing left to paint. */
	#hire(): Worker | null {
		let started = wrap(
			() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
		);
		if (isFailure(started)) return null;
		let worker = started.data;
		worker.addEventListener("message", ({ data }: MessageEvent<Delivery>) => {
			this.#keep(data);
			if (this.#asked.size === 0) this.#dismiss();
		});
		worker.addEventListener("error", () => {
			this.#dismiss();
			for (let [name, look] of this.#asked) void this.#paintHere(name, look);
		});
		return worker;
	}

	/** Ends the thread; the next stratum starts another. */
	#dismiss(): void {
		this.#worker?.terminate();
		this.#worker = null;
	}

	/** Keeps a stratum that arrived. */
	#keep({ name, painted }: Delivery): void {
		this.#ready.set(name, showStratum(painted));
		this.#asked.delete(name);
	}
}
