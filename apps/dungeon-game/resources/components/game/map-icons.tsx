/**
 * The colors of the map, and the kinds of room its legend explains.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { ROOM_PAINT } from "~/resources/art/menus/map/room";

import { ROOMS } from "~/resources/art/menus/map/room";

import { PixelIcon } from "./pixel-icon";

/** The color of a way between two rooms. */
export const WAY_PAINT = "#5a62a8";

namespace RoomIcon {
	export interface Props {
		state: keyof typeof ROOM_PAINT;
	}
}

/** A room as the map shows it, for the legend. */
export function RoomIcon(handle: Handle<RoomIcon.Props>) {
	return () => <PixelIcon bitmap={ROOMS[handle.props.state]} />;
}
