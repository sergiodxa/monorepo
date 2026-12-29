/**
 * How the buttons of the cheats answer: what each one does, keeping the pointer on what the mouse
 * presses, which Safari takes away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cheat } from "~/app/services/game/cheats/cheats";
import type { Play } from "~/app/services/play/play";
import type { Screen } from "~/app/services/play/screen";

/** What a button of the cheats does. */
export type Answer = (play: Play) => void;

/** The answer of a button that uses a cheat, which may depend on what is picked in its window. */
export function uses(cheat: (play: Play) => Cheat): Answer {
	return (play) => play.desk.use(cheat(play));
}

/** What a screen does with each button, by its `intent`. */
export function answersOf(
	answers: ReadonlyArray<readonly [string, Answer]>,
): NonNullable<Screen["intents"]> {
	return Object.fromEntries(
		answers.map(([intent, answer]) => [
			intent,
			(play: Play, button: HTMLButtonElement) => {
				button.focus({ preventScroll: true });
				answer(play);
			},
		]),
	);
}
