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

/** What a stratum is known by: everything that changes how it looks. */
function nameOf(look: StratumLook): string {
	return Object.values(look).join("/");
}

/** The milliseconds a thread has for one stratum before it is taken for lost, many times what a slow tablet needs. */
const PATIENCE = 12_000;

/** The strata of the page. */
export class Gallery {
	#ready = new Map<string, { look: StratumLook; pictures: StratumPictures }>();
	/** The ones to paint, the next one first. */
	#waiting: Order[] = [];
	#painting: Order | null = null;
	/** The ones that cannot be painted, so nobody goes on trying in every frame. */
	#broken = new Set<string>();
	#worker: Worker | null = null;
	#watch: ReturnType<typeof setTimeout> | undefined;

	/**
	 * A stratum, or null while it is being painted; asking for it has it painted. The one the character is in is
	 * asked for as urgent, and goes before all the others that wait.
	 */
	find(look: StratumLook, isUrgent = false): StratumPictures | null {
		let name = nameOf(look);
		let ready = this.#ready.get(name);
		if (ready !== undefined) return ready.pictures;
		if (this.#painting?.name === name || this.#broken.has(name)) return null;
		let place = this.#waiting.findIndex((order) => order.name === name);
		if (place < 0) this.#waiting[isUrgent ? "unshift" : "push"]({ name, look });
		else if (isUrgent && place > 0) this.#waiting.unshift(...this.#waiting.splice(place, 1));
		this.#next();
		return null;
	}

	/**
	 * What a place can be drawn with until its own stratum is ready: one of the same stone, of the same style when
	 * there is one. The den of a dragon and the lair have a stone of their own, so any of the Abyss does for them.
	 */
	near({ den, isAbyss, isLair, stratum, style }: StratumLook): StratumPictures | null {
		let usual = [...this.#ready.values()].filter(
			({ look }) => !look.isLair && look.isAbyss === isAbyss,
		);
		let alike = usual.filter(({ look }) => look.stratum === stratum);
		if (alike.length === 0 && (den !== null || isLair)) alike = usual;
		let best = alike.find(({ look }) => look.style === style && look.den === null) ?? alike[0];
		return best?.pictures ?? null;
	}

	/** Starts the next one, one at a time so an urgent one never waits for more than one. */
	#next(): void {
		if (this.#painting !== null) return;
		let order = this.#waiting.shift();
		if (order === undefined) {
			this.#dismiss();
			return;
		}
		this.#painting = order;
		this.#worker ??= this.#hire();
		if (this.#worker === null) {
			void this.#paintHere(order);
			return;
		}
		this.#worker.postMessage(order);
		this.#watch = setTimeout(() => this.#takeOver(), PATIENCE);
	}

	/** Paints on the page's own thread, for a browser that gives no other or that ended it. */
	async #paintHere({ look, name }: Order): Promise<void> {
		let painted = await wrap(() => paintStratum(look));
		if (isFailure(painted)) this.#broken.add(name);
		this.#keep(name, isFailure(painted) ? null : painted.data);
	}

	/** Paints here what a thread left undone. */
	#takeOver(): void {
		this.#dismiss();
		if (this.#painting !== null) void this.#paintHere(this.#painting);
	}

	/** Starts the thread, which ends once it has nothing left to paint. */
	#hire(): Worker | null {
		let started = wrap(
			() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
		);
		if (isFailure(started)) return null;
		let worker = started.data;
		worker.addEventListener("message", ({ data }: MessageEvent<Delivery>) =>
			this.#keep(data.name, data.painted),
		);
		worker.addEventListener("error", () => this.#takeOver());
		return worker;
	}

	/** Ends the thread; the next stratum starts another. */
	#dismiss(): void {
		clearTimeout(this.#watch);
		this.#worker?.terminate();
		this.#worker = null;
	}

	/** Keeps the stratum that arrived, if it could be painted, and goes on with the next. */
	#keep(name: string, painted: PaintedStratum | null): void {
		if (this.#painting?.name !== name) return;
		clearTimeout(this.#watch);
		let { look } = this.#painting;
		if (painted !== null) this.#ready.set(name, { look, pictures: showStratum(painted) });
		this.#painting = null;
		this.#next();
	}
}
