/**
 * Where the blog layout learns which shelf-furnished rooms this request's hallway links to.
 * The server connects it to the request once at startup; until then, and in a browser test
 * rendering one view, the hallway lists only the rooms the author's posts furnish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RoomSlug } from "~/config/rooms";

/** The reader the server installs; it answers for the request being rendered. */
const SOURCE: { read: () => ReadonlyArray<RoomSlug> } = { read: () => [] };

/** The shelf-furnished rooms with something to show on the page being rendered. */
export function shelvedRooms(): ReadonlyArray<RoomSlug> {
	return SOURCE.read();
}

/**
 * Connects the layout to the request, so every page's hallway reflects the shelves.
 *
 * @param read Returns the shelf rooms published for the current request.
 */
export function readShelvedRoomsFrom(read: () => ReadonlyArray<RoomSlug>): void {
	SOURCE.read = read;
}
