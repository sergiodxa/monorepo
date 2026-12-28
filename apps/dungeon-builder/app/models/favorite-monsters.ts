/**
 * The monsters the player keeps at hand on the build bar. They belong to the player and not to a dungeon, so
 * they live in the browser apart from the saves, and each stays in the place it was given.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";

import type { SpeciesId } from "~/app/services/game/types";

import { SPECIES } from "~/app/services/game/balance";

/** The entry of the browser's storage. Saves begin with another word, so no list of them finds it. */
const KEY = "dungeon-builder-favorites";

/** How many places the bar has. */
export const PLACES = 4;

const SAVED = s.array(s.nullable(s.string()));

/** The places of the bar, in order; null is an empty one. */
export type Places = readonly (SpeciesId | null)[];

/** Whether a word names a monster of the catalog. */
function isSpecies(id: string): id is SpeciesId {
	return Object.hasOwn(SPECIES, id);
}

/** The first three monsters of the catalog, with the last place free. */
function firstPlaces(): Places {
	let [one = null, two = null, three = null] = Object.keys(SPECIES).filter(isSpecies);
	return [one, two, three, null];
}

/** The favorites of this browser. When it keeps nothing, they last as long as the page. */
export class FavoriteMonsters {
	#places: Places | null = null;

	/** Asks for the storage each time, since reaching for a blocked one throws. */
	constructor(readonly open: () => Storage = () => window.localStorage) {}

	/** Every place of the bar. A value that is missing or broken gives the first three monsters. */
	get places(): Places {
		this.#places ??= this.#read();
		return this.#places;
	}

	/** Whether a monster is on the bar. */
	has(species: SpeciesId): boolean {
		return this.places.includes(species);
	}

	/** Pins a monster to a place, the first free one unless it is said. Answers whether there was one. */
	pin(species: SpeciesId, place = this.places.indexOf(null)): boolean {
		if (this.has(species)) return true;
		if (place < 0 || place >= PLACES) return false;
		this.#write(this.places.with(place, species));
		return true;
	}

	/** Frees the place of a monster; the others stay where they are. */
	unpin(species: SpeciesId): void {
		this.#write(this.places.map((one) => (one === species ? null : one)));
	}

	#read(): Places {
		let raw = wrap((): unknown => JSON.parse(this.open().getItem(KEY) ?? "null"));
		if (isFailure(raw)) return firstPlaces();
		let parsed = s.parseSafe(SAVED, raw.data);
		if (!parsed.success || parsed.value.length !== PLACES) return firstPlaces();
		let places = parsed.value.flatMap((id) => (id === null || isSpecies(id) ? [id] : []));
		let pinned = places.filter((id) => id !== null);
		let isWhole = places.length === PLACES && new Set(pinned).size === pinned.length;
		return isWhole ? places : firstPlaces();
	}

	#write(places: Places): void {
		this.#places = places;
		wrap(() => this.open().setItem(KEY, JSON.stringify(places)));
	}
}
