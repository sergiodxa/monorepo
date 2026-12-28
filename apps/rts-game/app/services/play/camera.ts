/**
 * The place on the map the page shows, and the way between tiles and pixels. Tiles lie as diamonds twice
 * as wide as they are tall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TILE } from "~/resources/art/draw";

/** A place in tiles, or in pixels of the page. */
export interface Place {
	x: number;
	y: number;
}

/** How far the page can come close and go away. */
const ZOOM = { least: 0.5, most: 2 } as const;

/** What the page shows of the map. */
export class Camera {
	/** The tile in the middle of the page. */
	x = 0;
	y = 0;
	zoom = 1;
	/** The size of the page in pixels. */
	width = 1;
	height = 1;

	/** The camera of a map with this many tiles on each side. */
	constructor(readonly side: number) {}

	/** Where a place of the map is on the page. */
	toPage(x: number, y: number): Place {
		let [dx, dy] = [x - this.x, y - this.y];
		return {
			x: this.width / 2 + ((dx - dy) * TILE.width * this.zoom) / 2,
			y: this.height / 2 + ((dx + dy) * TILE.height * this.zoom) / 2,
		};
	}

	/** The place of the map under a pixel. */
	toMap(x: number, y: number): Place {
		let across = (x - this.width / 2) / ((TILE.width * this.zoom) / 2);
		let down = (y - this.height / 2) / ((TILE.height * this.zoom) / 2);
		return { x: this.x + (across + down) / 2, y: this.y + (down - across) / 2 };
	}

	/** Moves by pixels of the page, without leaving the map. */
	pan(x: number, y: number): void {
		let to = this.toMap(this.width / 2 + x, this.height / 2 + y);
		this.look(to.x, to.y);
	}

	/** Puts a place in the middle. */
	look(x: number, y: number): void {
		this.x = Math.max(0, Math.min(this.side, x));
		this.y = Math.max(0, Math.min(this.side, y));
	}

	/** Comes closer or goes away, keeping what is under a pixel where it is. */
	zoomAt(factor: number, x: number, y: number): void {
		let before = this.toMap(x, y);
		this.zoom = Math.max(ZOOM.least, Math.min(ZOOM.most, this.zoom * factor));
		let after = this.toMap(x, y);
		this.look(this.x + before.x - after.x, this.y + before.y - after.y);
	}

	/** Whether a place is on the page, give or take some pixels. */
	shows({ x, y }: Place, margin: number): boolean {
		let reach = margin * this.zoom;
		return x > -reach && y > -reach && x < this.width + reach && y < this.height + reach;
	}
}
