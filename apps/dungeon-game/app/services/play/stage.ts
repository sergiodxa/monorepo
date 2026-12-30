/**
 * The place of the page the game is drawn on, measured: how large it is, how much of the page each
 * unit of the game takes, and what goes over it on a touch screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DETAIL } from "~/resources/art/sprite";

import type { Play } from "./play";
import type { ShowTouch } from "./touch-view";

import { farther, fitGame } from "./fit";
import { frontMenu } from "./focus";
import { statusOf } from "./hud-layout";
import { holdOf, isUpright } from "./touch";
import { viewOf } from "./touch-view";

/** A device whose only way in is a finger, as every phone and most tablets are. */
export const TOUCH_ONLY = "(hover: none) and (pointer: coarse)";

/** A screen that takes fingers, also when a keyboard or a gamepad is connected to it. */
const HAS_FINGERS = "(any-pointer: coarse)";

/** The stage as it is on the page now. */
interface StageView {
	/** Where it is in the window, in CSS pixels. */
	box: DOMRect;
	/** How tall it is in units of the game, and how many CSS pixels one takes. */
	height: number;
	unit: number;
}

/** The stage of one page. */
export class Stage {
	/** The element that covers the page, which carries the size of a pixel for everything in it. */
	root: HTMLElement | null = null;
	/** Shows a frame on the controls of a touch screen, once they are on the page. */
	showTouch: ShowTouch | null = null;
	#canvas: HTMLCanvasElement | null = null;
	#box: HTMLElement | null = null;
	#play: Play;

	/** Belongs to the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The size of its canvas in pixels, which is what a frame costs to fill. */
	get pixels(): { width: number; height: number } {
		return { width: this.#canvas?.width ?? 0, height: this.#canvas?.height ?? 0 };
	}

	/** Its measures, or null until something was drawn on it. */
	get view(): StageView | null {
		if (this.#canvas === null || this.#box === null || this.#canvas.height === 0) return null;
		let { clientHeight, height } = this.#canvas;
		return {
			box: this.#box.getBoundingClientRect(),
			height: height / DETAIL,
			unit: (clientHeight / height) * DETAIL,
		};
	}

	/** Takes the canvas of the page, and gives the game its box now and each time it changes. */
	take(canvas: HTMLCanvasElement, signal: AbortSignal): void {
		this.#canvas = canvas;
		this.#box = canvas.closest<HTMLElement>("[data-stage]");
		if (this.#box === null) return;
		let observer = new ResizeObserver(() => this.#fit());
		observer.observe(this.#box);
		signal.addEventListener("abort", () => observer.disconnect());
	}

	/** Shows this moment on the controls of the screen, which go away behind a menu. */
	refresh(): void {
		let { view } = this;
		let { engine, playthrough, renderer, status: moment } = this.#play;
		if (view === null || renderer === null) return;
		let status = statusOf(engine, renderer.hudOf(engine), renderer.hudUnit);
		this.root?.style.setProperty("--status", `${status.height}px`);
		let isPlaying = moment === "playing" && frontMenu() === null;
		this.showTouch?.({
			view: isPlaying ? viewOf(engine, playthrough.look) : null,
			upright: isUpright(window.innerWidth, window.innerHeight),
			status,
		});
	}

	/** Fills the box with the game, as each device shows it. */
	#fit(): void {
		if (this.#box === null) return;
		let { innerHeight, innerWidth } = window;
		let density = window.devicePixelRatio;
		let near = fitGame(
			{ width: this.#box.clientWidth, height: this.#box.clientHeight },
			{
				density,
				hasFingers: matchMedia(HAS_FINGERS).matches,
				phone: matchMedia(TOUCH_ONLY).matches ? holdOf(innerWidth, innerHeight) : null,
			},
		);
		let home = Number.parseFloat(getComputedStyle(this.#box).getPropertyValue("--home")) || 0;
		this.#play.renderer?.resize(near, { far: farther(near, density), home });
	}
}
