/**
 * The canvas confetti shows on, whichever thread draws it. It opens in the browser's top layer,
 * above any open dialog, and lets every click through to the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The most canvas pixels per CSS pixel: a sharper screen costs memory nobody sees in motion. */
const MAX_DENSITY = 2;

/** How many pixels a canvas needs to cover the viewport. */
export interface Size {
	width: number;
	height: number;
	/** Canvas pixels per CSS pixel. */
	density: number;
}

/** Opens a canvas over the whole viewport, whatever the page's own styles say of canvases. */
export function openCanvas(): HTMLCanvasElement {
	let canvas = document.createElement("canvas");
	canvas.popover = "manual";
	canvas.setAttribute("aria-hidden", "true");
	canvas.dataset.confetti = "";
	Object.assign(canvas.style, {
		all: "initial",
		position: "fixed",
		inset: "0",
		display: "block",
		width: "100%",
		height: "100%",
		pointerEvents: "none",
	});
	document.documentElement.append(canvas);
	canvas.showPopover();
	return canvas;
}

/** Puts an open canvas back on top, covering a dialog that opened since. */
export function raise(canvas: HTMLCanvasElement): void {
	canvas.hidePopover();
	canvas.showPopover();
}

/** The size that keeps `canvas` sharp in the viewport as it is now. */
export function measure(canvas: HTMLCanvasElement): Size {
	let density = Math.min(devicePixelRatio, MAX_DENSITY);
	return {
		width: Math.round(canvas.clientWidth * density),
		height: Math.round(canvas.clientHeight * density),
		density,
	};
}
