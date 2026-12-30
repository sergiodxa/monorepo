/**
 * Everything the game hears from the window: the keys, the first press that lets it sound, and the
 * player going to another window, which stops the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Play } from "./play";

import { pressOfFinger, pressOfKey } from "./cheat-code";
import { frontMenu, steerMenuWithKey } from "./focus";
import { isFullScreen, raiseDialogs } from "./full-screen";
import { TITLE_ID } from "./screen";

/**
 * Whether a key writes in a field, as the keyboard on the screen of a phone does. The device stays the
 * same then, so the rows keep their size and the next touch finds its button where it was.
 */
function isWriting({ target }: KeyboardEvent): boolean {
	return target instanceof HTMLInputElement && target.type === "text";
}

/**
 * Gives the game its keys, leaving the browser's shortcuts and the open menu alone. Enter and the
 * space bar press once each time they go down, so holding one stops at the screen it opened.
 */
function onKeyDown(event: KeyboardEvent, play: Play): void {
	let { input, screens } = play;
	if (event.metaKey || event.ctrlKey || event.altKey) return;
	let dialog = frontMenu();
	if (dialog !== null) {
		if (!isWriting(event)) play.useDevice("keyboard");
		if (dialog.id === TITLE_ID && !event.repeat) play.desk.hear(pressOfKey(event.key));
		let isBack = screens.isWayBack(dialog, event.code);
		let isHeld = event.repeat && !isWriting(event) && [" ", "Enter"].includes(event.key);
		let isUsed = !isWriting(event) && screens.holdByKey(dialog, event.code, event.repeat);
		if (isHeld || isBack || isUsed || steerMenuWithKey(dialog, event.code)) event.preventDefault();
		if (isBack && !event.repeat) screens.retreat(dialog);
		return;
	}
	if (screens.openByKey(event.code, event.repeat)) event.preventDefault();
	else if (event.repeat || input.press(event.code)) event.preventDefault();
}

/**
 * Hears the fingers on the title, whose swipes and touches over the drawing stand for the buttons a phone
 * does not have. The ones on its menu are left to the menu.
 */
function hearFingers(play: Play, signal: AbortSignal): void {
	let landed: { id: number; x: number; y: number } | null = null;
	window.addEventListener(
		"pointerdown",
		({ clientX: x, clientY: y, pointerId: id, pointerType, target }) => {
			let isOnMenu = target instanceof Element && target.closest("button") !== null;
			let isHeard = pointerType === "touch" && !isOnMenu && frontMenu()?.id === TITLE_ID;
			landed = isHeard ? { id, x, y } : null;
		},
		{ signal },
	);
	window.addEventListener(
		"pointerup",
		({ clientX: x, clientY: y, pointerId }) => {
			if (landed?.id === pointerId) play.desk.hear(pressOfFinger(landed, { x, y }));
			landed = null;
		},
		{ signal },
	);
}

/**
 * Changes to the finger as the device in use when one lands. The rows of a menu grow with it, so another
 * button can be under the finger when it lifts: the click goes to the one it landed on.
 */
function hearDevice(play: Play, signal: AbortSignal): void {
	let landed: HTMLButtonElement | null = null;
	window.addEventListener(
		"pointerdown",
		({ pointerType, target }) => {
			landed = null;
			if (pointerType !== "touch") return;
			let isNew = play.input.device !== "touch";
			play.useDevice("touch");
			if (isNew && target instanceof Element) landed = target.closest("button");
		},
		{ signal },
	);
	window.addEventListener(
		"click",
		(event) => {
			let button = landed;
			landed = null;
			if (button === null || !button.isConnected) return;
			if (event.target instanceof Node && button.contains(event.target)) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			button.click();
		},
		{ signal, capture: true },
	);
}

/** Listens for as long as the page has the game. */
export function listen(play: Play, signal: AbortSignal): void {
	let { input, screens, sounds } = play;
	let unlock = () => sounds.unlock(signal);
	for (let press of [
		"pointerdown",
		"pointerup",
		"touchend",
		"click",
		"gamepadconnected",
	] as const) {
		window.addEventListener(press, unlock, { signal });
	}
	hearDevice(play, signal);
	window.addEventListener(
		"keydown",
		(event) => {
			unlock();
			onKeyDown(event, play);
		},
		{ signal },
	);
	hearFingers(play, signal);
	window.addEventListener("keyup", (event) => input.release(event.code), { signal });
	let rest = () => {
		input.clear();
		screens.pause();
	};
	window.addEventListener("blur", rest, { signal });
	window.addEventListener("pagehide", rest, { signal });
	document.addEventListener(
		"visibilitychange",
		() => {
			sounds.rest(document.hidden);
			play.settings.gauge?.pause();
			if (document.hidden) rest();
		},
		{ signal },
	);
	document.addEventListener(
		"fullscreenchange",
		() => {
			play.isRefused = false;
			if (isFullScreen()) raiseDialogs();
			else screens.pause();
			void play.update();
		},
		{ signal },
	);
}
