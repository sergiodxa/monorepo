/**
 * The sheets of the creatures and the effects, painted before they are needed. What a room needs now goes
 * before what a floor may need later, and whoever asks for one still being painted gets the nearest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Picture } from "../sprite";
import type { QueenPart } from "../tiamat/queen/pieces";

import { showPixels } from "../sprite";

import type { Order } from "./orders";
import type { CreatureLook, PaintedSheet } from "./sheet";
import type { Delivery } from "./worker";

import { familyOf, orderOf, paintOrder, queenOrder } from "./orders";

/** A sheet ready to draw from. */
export interface Sheet extends Omit<PaintedSheet, "pixels"> {
	picture: Picture;
}

/** How many sheets stay, more than two strata need; the ones unused for longest go first. */
const KEPT = 160;

/** Paints sheets in the background and keeps them. */
export class Studio {
	#ready = new Map<string, Sheet>();
	/** What waits its turn, the first one next. */
	#waiting: Order[] = [];
	#painting: Order | null = null;
	#worker: Worker | null = null;
	/** Whether this browser gives no other thread, so the page paints. */
	#isAlone = false;

	/** How many sheets are still to be painted. */
	get pending(): number {
		return this.#waiting.length + (this.#painting === null ? 0 : 1);
	}

	/** Has looks painted before anything else that waits, the first one first. */
	hurry(orders: ReadonlyArray<Order>): void {
		let fresh = orders.filter(
			({ name }) => !this.#ready.has(name) && this.#painting?.name !== name,
		);
		if (fresh.length === 0) return;
		let names = new Set(fresh.map(({ name }) => name));
		this.#waiting = [...fresh, ...this.#waiting.filter(({ name }) => !names.has(name))];
		this.#next();
	}

	/** Has looks painted once nothing more urgent waits. */
	prepare(orders: ReadonlyArray<Order>): void {
		for (let order of orders) {
			let { name } = order;
			let isKnown = this.#ready.has(name) || this.#painting?.name === name;
			if (!isKnown && !this.#waiting.some((other) => other.name === name))
				this.#waiting.push(order);
		}
		this.#next();
	}

	/**
	 * The sheet of a creature. While it is being painted, the nearest one of the same creature: in another
	 * coat or phase, or null when there is none.
	 */
	creature(look: CreatureLook): Sheet | null {
		let order = orderOf(look);
		let ready = this.#take(order.name);
		if (ready !== null) return ready;
		if (this.#waiting[0]?.name !== order.name) this.hurry([order]);
		let family = familyOf(look);
		let near = [...this.#ready.keys()].filter((name) => name.startsWith(`${family}/`));
		let best = near.find((name) => name.startsWith(`${family}/${look.coat}`)) ?? near[0];
		return best === undefined ? null : this.#ready.get(best)!;
	}

	/** The sheet of an effect, or null while it is being painted. */
	effect(name: string): Sheet | null {
		let ready = this.#take(name);
		if (ready === null && this.#waiting[0]?.name !== name) this.hurry([{ name, kind: "effect" }]);
		return ready;
	}

	/** The sheet of a part of Tiamat, or null while it is being painted. */
	queen(part: QueenPart): Sheet | null {
		let order = queenOrder(part);
		let ready = this.#take(order.name);
		if (ready === null && this.#waiting[0]?.name !== order.name) this.hurry([order]);
		return ready;
	}

	/** Finds a sheet and notes that it is in use. */
	#take(name: string): Sheet | null {
		let sheet = this.#ready.get(name);
		if (sheet === undefined) return null;
		this.#ready.delete(name);
		this.#ready.set(name, sheet);
		return sheet;
	}

	/** Starts the next sheet, one at a time so an urgent one never waits for more than one. */
	#next(): void {
		if (this.#painting !== null) return;
		let order = this.#waiting.shift();
		if (order === undefined) {
			this.#dismiss();
			return;
		}
		this.#painting = order;
		if (!this.#isAlone) this.#worker ??= this.#hire();
		if (this.#worker === null) this.#paintHere(order);
		else this.#worker.postMessage(order);
	}

	/** Paints on the page's own thread, one sheet between frames. */
	#paintHere(order: Order): void {
		setTimeout(() => this.#keep({ name: order.name, painted: paintOrder(order) }));
	}

	/** Starts the thread. */
	#hire(): Worker | null {
		let started = wrap(
			() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
		);
		if (isFailure(started)) {
			this.#isAlone = true;
			return null;
		}
		let worker = started.data;
		worker.addEventListener("message", ({ data }: MessageEvent<Delivery>) => this.#keep(data));
		worker.addEventListener("error", () => {
			this.#isAlone = true;
			this.#dismiss();
			if (this.#painting !== null) this.#paintHere(this.#painting);
		});
		return worker;
	}

	/** Ends the thread; the next order starts another. */
	#dismiss(): void {
		this.#worker?.terminate();
		this.#worker = null;
	}

	/** Keeps a sheet that arrived, and goes on with the next. */
	#keep({ name, painted: { pixels, ...sheet } }: Delivery): void {
		this.#ready.set(name, { ...sheet, picture: showPixels(pixels) });
		let [oldest] = this.#ready.keys();
		if (this.#ready.size > KEPT && oldest !== undefined) this.#ready.delete(oldest);
		this.#painting = null;
		this.#next();
	}
}
