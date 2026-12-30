/**
 * A canvas that fills a screen of its own behind the words, in pixels of the menus. It follows the size of
 * the window and says which part of it is clear of a notch, so a scene only draws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { KEEPER } from "~/resources/art/keeper";

/** How large a scene is, and the part of it a frame can go around, in pixels of the menus. */
export interface Stage {
	size: { width: number; height: number };
	inside: { x: number; y: number; width: number; height: number };
	/** Where an element of the screen begins on the scene. */
	cornerOf: (element: Element) => { x: number; y: number };
}

/**
 * Calls `draw` for each moment from the first that `canBegin` allows, with the seconds since then, and
 * until the signal aborts. Answers false when there is nothing to draw on.
 */
export function playScene(
	canvas: HTMLCanvasElement,
	signal: AbortSignal,
	canBegin: () => boolean,
	draw: (context: CanvasRenderingContext2D, stage: Stage, passed: number) => void,
): boolean {
	KEEPER.view(canvas);
	let screen = canvas.closest("dialog");
	let context = canvas.getContext("2d");
	if (screen === null || context === null) return false;
	let start: number | null = null;
	let loop = (now: number) => {
		if (signal.aborted) return;
		requestAnimationFrame(loop);
		if (!screen.open || !canBegin()) return;
		start ??= now;
		let look = getComputedStyle(screen);
		let pixel = Number.parseFloat(look.getPropertyValue("--pixel")) || 1;
		let size = {
			width: Math.ceil(screen.clientWidth / pixel),
			height: Math.ceil(screen.clientHeight / pixel),
		};
		if (canvas.width !== size.width || canvas.height !== size.height) {
			Object.assign(canvas, size);
			canvas.style.inlineSize = `${size.width * pixel}px`;
			canvas.style.blockSize = `${size.height * pixel}px`;
		}
		let [top, right, bottom, left] = [
			look.paddingTop,
			look.paddingRight,
			look.paddingBottom,
			look.paddingLeft,
		].map((length) => Math.ceil((Number.parseFloat(length) || 0) / pixel));
		let inside = {
			x: left!,
			y: top!,
			width: size.width - left! - right!,
			height: size.height - top! - bottom!,
		};
		let cornerOf = (element: Element) => {
			let [box, room] = [screen.getBoundingClientRect(), element.getBoundingClientRect()];
			return {
				x: Math.round((room.left - box.left) / pixel),
				y: Math.round((room.top - box.top) / pixel),
			};
		};
		draw(context, { size, inside, cornerOf }, (now - start) / 1000);
	};
	requestAnimationFrame(loop);
	return true;
}
