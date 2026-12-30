/**
 * Another adventurer put on the floor the character is on, for tests about what comes of meeting one: chance only
 * brings them now and then, and those tests want one at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect } from "vitest";

import type { Game } from "../services/game/engine";
import type { Meeting, Sighting } from "../services/game/guildmates/others/state";

import { enterRoom } from "../services/game/below";
import { plan } from "../services/game/guildmates/others/placing";

/** Has a kind of meeting on this floor, with the character standing in its room, just come in. */
export function meetHere(game: Game, kind: Meeting, change: Partial<Sighting> = {}): Sighting {
	let { floor, progress, rooms, seed } = game;
	let made = plan(seed, progress, kind, { floor, rooms });
	expect(made).not.toBeNull();
	let sighting = { ...made!, ...change };
	progress.guildmates.others.sightings = [sighting];
	game.current = sighting.room;
	Object.assign(game.hero, { x: sighting.x, y: sighting.y + 12 });
	enterRoom(game);
	return sighting;
}
