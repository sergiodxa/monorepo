/**
 * What the mouse, a finger and the fields of a menu do in any screen of the game. Each press goes on to
 * the screen it is on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Play } from "./play";

import { OFFER_INTENT } from "./focus";

export { OFFER_INTENT };

/**
 * Applies a change of the options, and keeps them. It listens on the way down to the control, while the
 * control still has the value the player gave it.
 */
export function onInput(event: Event, play: Play): void {
	let field = event.target;
	if (!(field instanceof HTMLInputElement) || !play.settings.change(field)) return;
	if (field.name === "words") play.fit();
	if (field.name !== "music") play.sounds.play("ready", 0.4);
	void play.update();
}

/** Passes on a choice made in a screen. */
export function onChange(event: Event, play: Play): void {
	if (event.target instanceof HTMLInputElement) play.screens.change(event.target);
}

/**
 * Answers the buttons. The first touch of an offer only shows what it is, as moving the pointer to it
 * does, and the next one takes it; one that is only marked, which another touch undoes, is marked by the first. It also moves the focus to what the mouse presses, which Safari
 * leaves where it was, and counts a double click once, so its second half never answers another screen.
 * The buttons to the sides of a row answer every press, however fast, and leave the focus where it is.
 */
export function onClick(event: Event, { input, screens, sounds }: Play): void {
	if (event.isTrusted && event.target instanceof HTMLInputElement) event.target.focus();
	let button = event.target instanceof Element ? event.target.closest("button") : null;
	if (button === null) return;
	if (button.dataset.beside !== undefined) {
		sounds.play("cursor", 0.4);
		screens.answer(button);
		return;
	}
	let isFirst = button !== document.activeElement;
	if (input.device === "touch" && isFirst) button.focus({ preventScroll: true });
	if (event instanceof MouseEvent && event.detail > 1) return;
	if (button.value.startsWith(OFFER_INTENT)) {
		if (input.device === "touch" && isFirst && button.dataset.marks === undefined) return;
		screens.offer(button.value.slice(OFFER_INTENT.length), button.closest("dialog"));
		return;
	}
	sounds.play("accept", 0.4);
	if (button.name === "intent") screens.answer(button);
}

/**
 * Keeps the focus of a menu where it is when the mouse presses an empty place, or presses again as the
 * second half of a double click, so the arrows always have a place to go on from. Under a finger it
 * never moves by itself, which is how a click tells the first touch of an offer from the second.
 */
export function onMouseDown(event: MouseEvent, { input }: Play): void {
	if (!(event.target instanceof Element) || event.target.closest("dialog") === null) return;
	let isControl = event.target.closest("button, label, input") !== null;
	if (
		input.device === "touch" ||
		!isControl ||
		event.target.closest("[data-beside]") !== null ||
		(event.detail > 1 && event.target.closest("button") !== null)
	) {
		event.preventDefault();
	}
}

/** Sounds the pointer of a menu as it moves, and tells its screen which control it is on. */
export function onFocus(event: Event, { screens, sounds }: Play): void {
	if (!(event.target instanceof Element) || !event.target.matches("dialog *")) return;
	sounds.play("cursor", 0.3);
	if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement)
		screens.point(event.target);
}
