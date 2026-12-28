/**
 * Turns the mouse and the keyboard into what the player wants: picking, ordering, and moving the camera.
 * Letters answer by their place on the keyboard, so the panel works the same on any layout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Place } from "./camera";
import type { Play } from "./play";

import { KEYS } from "./hud";

/** Pixels the pointer moves before a press becomes a box. */
const DRAG = 6;

/** Pixels from the border of the page that move the camera, and its pace in pixels a second. */
const EDGE = 6;
const PACE = 900;

/** Milliseconds and pixels between the two halves of a double click. */
const DOUBLE = { time: 350, far: 8 } as const;

/** The keys that move the camera. */
const ARROWS: Record<string, Place> = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 },
};

/** Listens on a canvas and on the page until the signal is aborted. */
export function listen(play: Play, canvas: HTMLCanvasElement, signal: AbortSignal): void {
	let held = new Set<string>();
	let press: { button: number; from: Place; at: Place } | null = null;
	let lastClick = { time: 0, x: 0, y: 0 };
	/** Where the pointer is in the page, for its borders. */
	let edge: Place | null = null;

	let spotOf = (event: MouseEvent): Place => {
		let { left, top } = canvas.getBoundingClientRect();
		return { x: event.clientX - left, y: event.clientY - top };
	};

	canvas.addEventListener(
		"pointerdown",
		(event) => {
			let at = spotOf(event);
			play.pointer = at;
			canvas.setPointerCapture(event.pointerId);
			if (event.button === 0 && play.place(event.shiftKey)) return play.refresh();
			if (event.button === 2) {
				play.act(at, event.shiftKey);
				return play.refresh();
			}
			press = { button: event.button, from: at, at };
			if (event.button === 1) event.preventDefault();
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointermove",
		(event) => {
			let at = spotOf(event);
			play.pointer = at;
			if (press === null) return;
			if (press.button === 1) play.camera.pan(press.at.x - at.x, press.at.y - at.y);
			press.at = at;
			let isFar = Math.hypot(at.x - press.from.x, at.y - press.from.y) > DRAG;
			if (press.button === 0 && (isFar || play.box !== null)) {
				play.box = { from: press.from, to: at };
			}
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointerup",
		(event) => {
			if (play.finishLine(event.shiftKey)) return play.refresh();
			let ended = press;
			press = null;
			if (ended === null || ended.button !== 0) return;
			let at = spotOf(event);
			play.cancel();
			if (play.box !== null) {
				play.selection.drag(play.box.from, at, event.shiftKey);
				play.box = null;
				return play.refresh();
			}
			let isDouble =
				event.timeStamp - lastClick.time < DOUBLE.time &&
				Math.hypot(at.x - lastClick.x, at.y - lastClick.y) < DOUBLE.far;
			lastClick = { time: event.timeStamp, ...at };
			if (isDouble) play.selection.clickAll(at);
			else play.selection.click(at, event.shiftKey);
			play.refresh();
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointercancel",
		() => {
			press = null;
			play.box = null;
			play.cancel();
		},
		{ signal },
	);
	canvas.addEventListener("pointerleave", () => (play.pointer = null), { signal });
	canvas.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
	canvas.addEventListener(
		"wheel",
		(event) => {
			event.preventDefault();
			let { x, y } = spotOf(event);
			play.camera.zoomAt(Math.exp(-event.deltaY * 0.0016), x, y);
		},
		{ signal, passive: false },
	);

	document.addEventListener("mousemove", ({ clientX: x, clientY: y }) => (edge = { x, y }), {
		signal,
	});
	document.documentElement.addEventListener("mouseleave", () => (edge = null), { signal });
	window.addEventListener("blur", () => held.clear(), { signal });
	document.addEventListener("keyup", ({ code }) => held.delete(code), { signal });
	document.addEventListener(
		"keydown",
		(event) => {
			if (document.querySelector("dialog[open]") !== null) return;
			if (event.code in ARROWS) {
				held.add(event.code);
				event.preventDefault();
				return;
			}
			if (pressKey(play, event)) event.preventDefault();
		},
		{ signal },
	);

	let last = performance.now();
	let glide = (now: number) => {
		if (signal.aborted) return;
		requestAnimationFrame(glide);
		let far = (PACE * Math.min(100, now - last)) / 1000;
		last = now;
		let [x, y] = [0, 0];
		for (let code of held) {
			x += ARROWS[code]!.x;
			y += ARROWS[code]!.y;
		}
		if (edge !== null && press === null && document.hasFocus()) {
			if (edge.x <= EDGE) x -= 1;
			if (edge.x >= window.innerWidth - EDGE) x += 1;
			if (edge.y <= EDGE) y -= 1;
			if (edge.y >= window.innerHeight - EDGE) y += 1;
		}
		if (x !== 0 || y !== 0) play.camera.pan(x * far, y * far);
	};
	requestAnimationFrame(glide);
}

/** Answers a key, and whether it was one of the game's. */
function pressKey(play: Play, event: KeyboardEvent): boolean {
	let { code } = event;
	if (event.metaKey || event.altKey) return false;
	if (code.startsWith("Digit")) {
		let number = code.slice("Digit".length);
		if (event.ctrlKey) play.selection.keep(number);
		else if (play.selection.recall(number)) play.goTo(play.selection.entities[0]!);
		play.cancel();
		play.refresh();
		return true;
	}
	if (event.ctrlKey) return false;
	let slot = KEYS.findIndex((key) => code === `Key${key}`);
	if (slot !== -1) {
		let choice = play.hud.choices[slot];
		if (choice === null || choice === undefined) return false;
		play.choose(choice.intent);
		return true;
	}
	switch (code) {
		case "Escape":
			play.back();
			return true;
		case "Space":
			if (play.pending === null) return false;
			play.turn();
			return true;
		case "Period":
			play.nextIdle();
			return true;
		case "KeyH":
			play.goHome();
			return true;
		case "KeyP":
			play.togglePause();
			return true;
		case "Delete":
		case "Backspace":
			play.choose("remove");
			return true;
		default:
			return false;
	}
}
