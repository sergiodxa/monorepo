/**
 * Turns the mouse, the fingers and the keyboard into what the player wants: moving the view, using a tool
 * and selecting. Letters answer by their place on the keyboard, so they work the same on any layout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/game/types";

import type { Play } from "./play";
import type { Category } from "./tools";

import { PACES } from "./clock";
import { CATEGORIES, FAVORITE_KEYS, FIXED, NUMBERED, optionsOf, ROW_KEYS, rowIdOf } from "./tools";

/** Pixels of the page a press moves before it stops being a click. */
const DRAG = 5;

/** How fast the keys move the view, in pixels of the page a second. */
const PACE = 850;

/** How much the wheel turns for one step of the zoom, and the milliseconds between two steps. */
const NOTCH = { turn: 40, wait: 90 } as const;

/** How much two fingers part for one step of the zoom. */
const PINCH = 1.3;

/** The keys that move the view. */
const MOVES: Record<string, Point> = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 },
	KeyA: { x: -1, y: 0 },
	KeyD: { x: 1, y: 0 },
	KeyW: { x: 0, y: -1 },
	KeyS: { x: 0, y: 1 },
};

/** A press on the dungeon. */
interface Press {
	button: number;
	from: Point;
	at: Point;
	isDrag: boolean;
	/** It began with a tool in the hand. */
	isTool: boolean;
}

/** Listens on a canvas and on the page until the signal is aborted. `leave` runs when Escape has nothing to drop. */
export function listen(
	play: Play,
	canvas: HTMLCanvasElement,
	leave: () => void,
	signal: AbortSignal,
): void {
	listenPointer(play, canvas, signal);
	listenWheel(play, canvas, signal);
	listenKeys(play, leave, signal);
}

/** Where an event is on the canvas, in screen pixels. */
function spotOf(event: MouseEvent, canvas: HTMLCanvasElement, density: number): Point {
	let { left, top } = canvas.getBoundingClientRect();
	return { x: (event.clientX - left) * density, y: (event.clientY - top) * density };
}

function listenPointer(play: Play, canvas: HTMLCanvasElement, signal: AbortSignal): void {
	let press: Press | null = null;
	let fingers = new Map<number, Point>();
	let pinch: { far: number; middle: Point } | null = null;

	/** How far apart two fingers are, and the place between them. */
	let measure = () => {
		let [one, other] = [...fingers.values()] as [Point, Point];
		let middle = { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 };
		return { far: Math.hypot(one.x - other.x, one.y - other.y), middle };
	};

	canvas.addEventListener(
		"pointerdown",
		(event) => {
			if (play.row !== null) return closeRow(play);
			let at = spotOf(event, canvas, play.camera.density);
			canvas.setPointerCapture(event.pointerId);
			play.isFinger = event.pointerType === "touch";
			if (event.pointerType === "touch") fingers.set(event.pointerId, at);
			if (fingers.size > 2) return;
			if (fingers.size === 2) {
				play.drop();
				play.pointer = null;
				press = null;
				pinch = measure();
				return;
			}
			if (event.button === 1) event.preventDefault();
			play.pointer = at;
			let isTool = event.button === 0 && play.tool !== null;
			press = { button: event.button, from: at, at, isDrag: false, isTool };
			if (isTool) play.press();
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointermove",
		(event) => {
			if (event.pointerType === "touch" && !fingers.has(event.pointerId)) return;
			let at = spotOf(event, canvas, play.camera.density);
			if (fingers.has(event.pointerId)) fingers.set(event.pointerId, at);
			if (pinch !== null) {
				if (fingers.size !== 2) return;
				let now = measure();
				play.pan(pinch.middle.x - now.middle.x, pinch.middle.y - now.middle.y);
				pinch.middle = now.middle;
				let share = now.far / pinch.far;
				if (share < PINCH && share > 1 / PINCH) return;
				play.camera.zoom(share > 1 ? 1 : -1, now.middle);
				pinch.far = now.far;
				return;
			}
			play.pointer = at;
			if (press === null) return;
			let far = Math.hypot(at.x - press.from.x, at.y - press.from.y);
			if (far > DRAG * play.camera.density) press.isDrag = true;
			if (press.isDrag && !press.isTool) play.pan(press.at.x - at.x, press.at.y - at.y);
			if (press.isDrag) press.at = at;
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointerup",
		(event) => {
			if (!fingers.delete(event.pointerId) && event.pointerType === "touch") return;
			if (pinch !== null) {
				if (fingers.size === 0) pinch = null;
				return;
			}
			let ended = press;
			press = null;
			let at = spotOf(event, canvas, play.camera.density);
			play.pointer = at;
			if (ended === null) return;
			if (ended.isTool) play.release();
			else if (!ended.isDrag && ended.button === 2) play.back();
			else if (!ended.isDrag && ended.button === 0) play.select(at);
			if (event.pointerType === "touch") play.pointer = null;
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointercancel",
		(event) => {
			fingers.delete(event.pointerId);
			press = null;
			pinch = null;
			play.drop();
			play.pointer = null;
		},
		{ signal },
	);
	canvas.addEventListener("pointerleave", () => (play.pointer = null), { signal });
	canvas.addEventListener(
		"contextmenu",
		(event) => {
			event.preventDefault();
			if (press?.isTool === true) {
				press = null;
				play.back();
			}
		},
		{ signal },
	);
}

function listenWheel(play: Play, canvas: HTMLCanvasElement, signal: AbortSignal): void {
	let turned = 0;
	let lastAt = 0;
	canvas.addEventListener(
		"wheel",
		(event) => {
			event.preventDefault();
			if (event.timeStamp - lastAt < NOTCH.wait) return;
			if (Math.sign(event.deltaY) !== Math.sign(turned)) turned = 0;
			turned += event.deltaY * (event.ctrlKey ? 6 : 1) * (event.deltaMode === 0 ? 1 : 20);
			if (Math.abs(turned) < NOTCH.turn) return;
			play.camera.zoom(turned < 0 ? 1 : -1, spotOf(event, canvas, play.camera.density));
			turned = 0;
			lastAt = event.timeStamp;
		},
		{ signal, passive: false },
	);
}

function listenKeys(play: Play, leave: () => void, signal: AbortSignal): void {
	let held = new Set<string>();
	window.addEventListener("blur", () => held.clear(), { signal });
	document.addEventListener("mousedown", keepKeys, { signal });
	document.addEventListener("keyup", ({ code }) => held.delete(code), { signal });
	document.addEventListener(
		"keydown",
		(event) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (document.querySelector("dialog[open]") !== null) return;
			if (event.code in MOVES) {
				held.add(event.code);
				event.preventDefault();
				return;
			}
			let isOnButton = event.target instanceof HTMLButtonElement;
			if (event.repeat || (isOnButton && event.code === "Space")) return;
			if (pressKey(play, event.code, leave)) event.preventDefault();
		},
		{ signal },
	);

	let last = performance.now();
	let glide = (now: number) => {
		if (signal.aborted) return;
		requestAnimationFrame(glide);
		let far = (PACE * play.camera.density * Math.min(100, now - last)) / 1000;
		last = now;
		let [x, y] = [0, 0];
		for (let code of held) {
			x += MOVES[code]!.x;
			y += MOVES[code]!.y;
		}
		if (x !== 0 || y !== 0) play.pan(x * far, y * far);
	};
	requestAnimationFrame(glide);
}

/** Keeps the focus away from a button pressed with the mouse, so Space goes on pausing the game. */
function keepKeys(event: MouseEvent): void {
	if (!(event.target instanceof Element) || event.target.closest("dialog") !== null) return;
	if (event.target.closest("button") !== null) event.preventDefault();
}

/** Closes the row that is open over the bar. */
function closeRow(play: Play): void {
	if (play.row !== null) document.getElementById(rowIdOf(play.row))?.hidePopover();
}

/** Opens or closes a row. */
function toggleRow(category: Category): void {
	document.getElementById(rowIdOf(category))?.togglePopover();
}

/** Answers a letter of the bar, and whether it was one: a tool, a row or a favorite. */
function pressLetter(play: Play, letter: string): boolean {
	let category = CATEGORIES.find((one) => ROW_KEYS[one] === letter);
	if (category !== undefined) {
		toggleRow(category);
		return true;
	}
	let fixed = (["dig", "fill", "remove"] as const).find((one) => FIXED[one] === letter);
	let place = FAVORITE_KEYS.findIndex((key) => key === letter);
	let tool = fixed ?? play.favorites.places[place];
	if (tool === undefined) return false;
	if (tool === null) toggleRow("monsters");
	else {
		closeRow(play);
		play.hold(tool);
	}
	return true;
}

/** Answers a number: an option of the row that is open or, without one, how fast the game runs. */
function pressNumber(play: Play, number: number): boolean {
	if (play.row !== null) {
		let option = number <= NUMBERED ? optionsOf(play.row)[number - 1] : undefined;
		if (option === undefined) return true;
		closeRow(play);
		play.take(option);
		return true;
	}
	let pace = PACES[number - 1];
	if (pace === undefined) return false;
	play.setPace(pace);
	return true;
}

/** Answers a key, and whether it was one of the game's. */
function pressKey(play: Play, code: string, leave: () => void): boolean {
	let found = /^(?:Key(?<letter>[A-Z])|(?:Digit|Numpad)(?<number>[1-9]))$/u.exec(code)?.groups;
	if (found?.number !== undefined) return pressNumber(play, Number(found.number));
	if (found?.letter !== undefined && pressLetter(play, found.letter)) return true;
	switch (code) {
		case "Space":
			play.togglePause();
			return true;
		case "Escape":
			if (play.row !== null) closeRow(play);
			else if (!play.back()) leave();
			return true;
		case "PageUp":
			play.show(play.floor - 1);
			return true;
		case "PageDown":
			play.show(play.floor + 1);
			return true;
		case "KeyB":
			play.toggleFollow();
			return true;
		default:
			return false;
	}
}
