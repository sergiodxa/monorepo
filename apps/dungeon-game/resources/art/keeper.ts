/**
 * Knows how to paint every canvas of the page again. A browser may drop what canvases hold, as Safari does
 * without a word when its graphics process ends; the keeper notices and brings all of them back in place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Paints a canvas whole, starting from an empty one with a context as new. */
export type Paint = (context: CanvasRenderingContext2D) => void;

/** The painting of a canvas that its owner paints whole in every frame, which only has to start clean. */
function leaveClean(): void {}

/** Milliseconds between two looks while the game is on screen. */
const BETWEEN_LOOKS = 1000;

/** Milliseconds without a frame that mean the page was away, which is looked into at once. */
const AWAY = 400;

/** Milliseconds without news that mean a browser that gives canvases back by turns has given them all. */
const SETTLED = 150;

/** Canvases and how to paint each, in the order they came and for as long as someone else holds them. */
class Shelf {
	#canvases: WeakRef<HTMLCanvasElement>[] = [];
	#paints = new WeakMap<HTMLCanvasElement, Paint>();

	/** How many canvases are still in use. */
	get size(): number {
		this.#canvases = this.#canvases.filter((canvas) => canvas.deref() !== undefined);
		return this.#canvases.length;
	}

	/** Adds a canvas, or changes how one is painted, answering whether it is new. */
	add(canvas: HTMLCanvasElement, paint: Paint): boolean {
		let isNew = !this.#paints.has(canvas);
		this.#paints.set(canvas, paint);
		if (isNew) this.#canvases.push(new WeakRef(canvas));
		return isNew;
	}

	/** Paints all of them again, the first ones first since later ones may copy from them. */
	paint(): void {
		for (let held of this.#canvases) {
			let canvas = held.deref();
			if (canvas !== undefined) renew(canvas, this.#paints.get(canvas)!);
		}
	}
}

/** Whether the browser told that a canvas is lost and will tell when it is back. Safari never tells. */
function isAwaited(context: CanvasRenderingContext2D): boolean {
	return "isContextLost" in context && context.isContextLost();
}

/**
 * Empties a canvas and paints it, unless the browser still has to give it back. Setting its size also gives its context every setting anew, which
 * Safari otherwise keeps from before while what draws has forgotten them, and paints in black.
 */
function renew(canvas: HTMLCanvasElement, paint: Paint): void {
	let context = canvas.getContext("2d")!;
	if (isAwaited(context)) return;
	let { width } = canvas;
	canvas.width = width;
	paint(context);
}

/** Keeps the canvases of a page painted. */
export class Keeper {
	/** Drawings that others copy from. */
	#pictures = new Shelf();
	/** Canvases that copy from drawings, on the page or on their way to it. */
	#views = new Shelf();
	/** One white pixel, painted before anything else, which is gone whenever something older than now is. */
	#witness: CanvasRenderingContext2D | null = null;
	/** Whether the browser gave a canvas back, empty, since the last frame. */
	#isTold = false;
	/** The last frame with news of canvases given back, while they are still to be painted. */
	#lastNews: number | null = null;
	#lastLook = Number.NEGATIVE_INFINITY;
	#lastFrame = Number.NEGATIVE_INFINITY;

	/** How many drawings and views are in use. */
	get size(): number {
		return this.#pictures.size + this.#views.size;
	}

	/**
	 * Makes a drawing that comes back by itself. What `paint` copies from has to be a drawing made before.
	 * `first` paints it this once, for one that is at hand now in a form too large to keep.
	 */
	picture(
		width: number,
		height: number,
		paint: Paint = leaveClean,
		first: Paint = paint,
	): HTMLCanvasElement {
		let canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		this.#watch(this.#pictures, canvas, paint);
		first(canvas.getContext("2d")!);
		return canvas;
	}

	/** Has a canvas painted again after all the drawings, and leaves its first painting to its owner. */
	view(canvas: HTMLCanvasElement, paint: Paint = leaveClean): void {
		this.#watch(this.#views, canvas, paint);
	}

	/**
	 * Looks whether the browser dropped the canvases, and paints them if so. Meant for every frame: it reads
	 * the one pixel now and then, and at once in the first frame after the page was away.
	 */
	look(now: number): void {
		let isBack = now - this.#lastFrame > AWAY;
		this.#lastFrame = now;
		if (this.#isTold) this.#lastNews = now;
		this.#isTold = false;
		if (this.#lastNews !== null) {
			if (now - this.#lastNews >= SETTLED) this.restore();
			return;
		}
		if (!isBack && now - this.#lastLook < BETWEEN_LOOKS) return;
		this.#lastLook = now;
		if (this.#isGone()) this.restore();
	}

	/** Paints again everything that is not still lost, which the browser will tell of. */
	restore(): void {
		this.#lastNews = null;
		this.#mark();
		this.#pictures.paint();
		this.#views.paint();
	}

	/** Puts a canvas on a shelf, and hears of it from the browsers that tell. */
	#watch(shelf: Shelf, canvas: HTMLCanvasElement, paint: Paint): void {
		if (this.#witness === null) this.#mark();
		if (shelf.add(canvas, paint)) canvas.addEventListener("contextrestored", this.#hear);
	}

	/** Notes that a canvas came back empty. */
	#hear = (): void => {
		this.#isTold = true;
	};

	/** Paints the witness. */
	#mark(): void {
		if (this.#witness === null) {
			let made = document.createElement("canvas");
			made.addEventListener("contextrestored", this.#hear);
			this.#witness = made.getContext("2d", { willReadFrequently: false })!;
		}
		let { canvas } = this.#witness;
		canvas.width = 1;
		canvas.height = 1;
		this.#witness.fillStyle = "#ffffff";
		this.#witness.fillRect(0, 0, 1, 1);
	}

	/** Whether the witness lost its pixel. */
	#isGone(): boolean {
		if (this.#witness === null || isAwaited(this.#witness)) return false;
		return this.#witness.getImageData(0, 0, 1, 1).data[3] !== 255;
	}
}

/** The keeper of the page, which every drawing and every screen shares. */
export const KEEPER = new Keeper();
