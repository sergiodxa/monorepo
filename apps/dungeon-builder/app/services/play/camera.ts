/**
 * The part of the floor the page shows. An art pixel always covers a whole number of screen pixels, on
 * screens of any density, so the drawings stay sharp while the view still glides one screen pixel at a time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/game/types";

import { toPixels } from "./iso";

/** The most screen pixels an art pixel covers, for each pixel of the page. */
const CLOSEST = 4;

/** A rectangle in art pixels. */
export interface Region {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** An art pixel in the middle of the page, and the pixels of the page each art pixel covers. */
export interface View extends Point {
	zoom: number;
}

/** What the page shows. Pointer places are in screen pixels. */
export class Camera {
	/** The art pixel in the middle of the page. */
	x = 0;
	y = 0;
	/** Screen pixels an art pixel covers; always whole. */
	scale = 2;
	/** The size of the page in screen pixels, and how many of them make one pixel of the page. */
	width = 1;
	height = 1;
	density = 1;
	/** A view to go back to as soon as the size of the page is known. */
	left: View | null = null;
	/** It has been put somewhere, so it stays where the player leaves it. */
	isPlaced = false;

	/** The camera of a floor with this many tiles on each side. */
	constructor(
		readonly columns: number,
		readonly rows: number,
	) {}

	/** Where the origin of the floor lands on the screen, in whole pixels. */
	get origin(): Point {
		return {
			x: Math.round(this.width / 2 - this.x * this.scale),
			y: Math.round(this.height / 2 - this.y * this.scale),
		};
	}

	/** The farthest and the closest scales of this screen. */
	get range(): { least: number; most: number } {
		return {
			least: Math.max(1, Math.floor(this.density / 2)),
			most: Math.round(CLOSEST * Math.max(1, this.density)),
		};
	}

	/** The art pixel under a screen pixel. */
	toArt({ x, y }: Point): Point {
		let { origin, scale } = this;
		return { x: (x - origin.x) / scale, y: (y - origin.y) / scale };
	}

	/** The screen pixel an art pixel starts at. */
	toScreen({ x, y }: Point): Point {
		let { origin, scale } = this;
		return { x: origin.x + x * scale, y: origin.y + y * scale };
	}

	/** Takes the size of the page. */
	resize(width: number, height: number, density: number): void {
		Object.assign(this, { width, height, density });
		this.scale = this.#clamp(this.scale);
	}

	/** Puts an art pixel in the middle, as far as the floor goes. */
	look({ x, y }: Point): void {
		let left = toPixels({ x: 0, y: this.rows }).x;
		let right = toPixels({ x: this.columns, y: 0 }).x;
		let bottom = toPixels({ x: this.columns, y: this.rows }).y;
		this.x = Math.max(left, Math.min(right, x));
		this.y = Math.max(0, Math.min(bottom, y));
	}

	/** Moves by screen pixels. */
	pan(x: number, y: number): void {
		this.look({ x: this.x + x / this.scale, y: this.y + y / this.scale });
	}

	/** Goes part of the way to an art pixel; `share` is how much of what is left, from 0 to 1. */
	glide(to: Point, share: number): void {
		this.look({ x: this.x + (to.x - this.x) * share, y: this.y + (to.y - this.y) * share });
	}

	/** Comes closer or goes away by whole steps, keeping what is under a screen pixel where it is. */
	zoom(steps: number, at: Point): void {
		let before = this.toArt(at);
		this.scale = this.#clamp(this.scale + steps);
		let after = this.toArt(at);
		this.look({ x: this.x + before.x - after.x, y: this.y + before.y - after.y });
	}

	/** What the page looks at, in measures that mean the same on a screen of another density. */
	get view(): View {
		return { x: this.x, y: this.y, zoom: this.scale / this.density };
	}

	/** Goes back to a view, as close to its zoom as this screen has. */
	restore({ x, y, zoom }: View): void {
		this.isPlaced = true;
		this.scale = this.#clamp(zoom * this.density);
		this.look({ x, y });
	}

	/**
	 * Shows a part of the floor whole, as close as it fits. What the page keeps covered at its left stays
	 * clear, in pixels of the page, as far as there is room at the right.
	 */
	frame({ bottom, left, right, top }: Region, covered = 0): void {
		this.isPlaced = true;
		let room = Math.min(this.width / (right - left), this.height / (bottom - top));
		let { density } = this;
		this.scale = this.#clamp(Math.min(Math.floor(room), Math.round(2 * density)));
		let spare = Math.max(0, (this.width / this.scale - (right - left)) / 2);
		let shift = Math.max(0, Math.min(spare, (covered * density) / this.scale - spare));
		this.look({ x: (left + right) / 2 - shift, y: (top + bottom) / 2 });
	}

	/** The art pixels on the page. */
	get region(): Region {
		let from = this.toArt({ x: 0, y: 0 });
		let to = this.toArt({ x: this.width, y: this.height });
		return {
			left: Math.floor(from.x),
			top: Math.floor(from.y),
			right: Math.ceil(to.x),
			bottom: Math.ceil(to.y),
		};
	}

	#clamp(scale: number): number {
		let { least, most } = this.range;
		return Math.max(least, Math.min(most, Math.round(scale)));
	}
}
