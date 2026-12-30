/**
 * The streets for a test: a playthrough that has just gone out to them, and somebody to talk to there with
 * the button, as a player does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Person, PersonId, Progress, Speech, Vector } from "../services/game/types";

import { Game, NO_CONTROLS } from "../services/game/engine";

import { growthAt, readyProgress } from "./game";

/** A game in the streets, with nothing asked by anybody unless the change says so. */
export function inStreets(change: Partial<Progress> = {}): Game {
	let game = new Game(7, {
		...readyProgress(),
		day: 6,
		deepest: 5,
		growth: growthAt(3),
		...change,
	});
	game.progress.requests.asked = [];
	game.progress.world.story.fragments.push("legend-1", "legend-2", "legend-3");
	Object.assign(game.hero, { x: 160, y: 152 });
	game.step(NO_CONTROLS);
	press(game);
	return game;
}

/** Presses the button once. */
export function press(game: Game): void {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Goes beside something of the place and uses it. */
export function useAt(game: Game, { x, y }: Vector): void {
	game.people = [];
	Object.assign(game.hero, { x, y: y + 8, facing: "up" });
	press(game);
}

/** Talks to somebody in the middle of the street, and answers what they say. */
export function talkTo(game: Game, id: PersonId): Speech | null {
	game.speech = null;
	let at = { x: 500, y: 420 };
	let still = { facing: "down", moving: false, walked: 0, talking: false, goal: null } as const;
	let person: Person = {
		id,
		x: at.x + 14,
		y: at.y,
		post: { x: at.x + 14, y: at.y },
		...still,
		pause: 99,
	};
	game.people = [person];
	Object.assign(game.hero, at);
	press(game);
	return game.speech;
}
