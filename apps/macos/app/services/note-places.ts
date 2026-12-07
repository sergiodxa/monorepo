/**
 * The places a note names: each line that starts with 📍 is an address, found with Apple
 * Maps, so the note's page can pin them on a live map. A line Maps cannot place is left off
 * the map, and the note reads the same either way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as maps from "@sdxc/desktop/macos/maps";
import { isSuccess } from "@sdxc/result";

/** The mark that starts a line naming a place. */
const PLACE_MARK = "📍";

/** A place a note names, where Maps found it. */
export interface NotePlace {
	/** The address as the note writes it. */
	name: string;
	latitude: number;
	longitude: number;
}

/** The addresses in `body`, one per line that starts with 📍, in the note's order. */
export function placeLines(body: string): string[] {
	return body
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line.startsWith(PLACE_MARK))
		.map((line) => line.slice(PLACE_MARK.length).trim())
		.filter((line) => line !== "");
}

/** Where Maps puts each address in `body`, looked up together; `[]` outside the app. */
export async function notePlaces(body: string, signal: AbortSignal): Promise<NotePlace[]> {
	let found = await Promise.all(
		placeLines(body).map(async (name) => {
			let places = await maps.geocode(name, { signal });
			let place = isSuccess(places) ? places.data[0] : undefined;
			return place === undefined
				? undefined
				: { name, latitude: place.latitude, longitude: place.longitude };
		}),
	);
	return found.filter((place) => place !== undefined);
}
