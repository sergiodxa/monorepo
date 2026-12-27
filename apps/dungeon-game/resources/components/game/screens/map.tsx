/**
 * The map of the whole floor, which stops the game while the player reads it. The button that opens it
 * also closes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { stratumOf } from "~/app/services/game/world/strata";
import { mapFloor } from "~/app/services/play/floor-map";
import { PAD } from "~/app/services/play/input";
import { menuSpace } from "~/app/services/play/page";
import { PAUSE_ID } from "~/app/services/play/screen";
import { placeText } from "~/app/services/play/world-words";

import { MapMenu } from "../map-menu";

/** The dialog of the map. */
const MAP_ID = "floor-map";

/** What the window takes around the drawing, and the rows a finger makes taller, in its pixels. */
const AROUND = { width: 40, height: 110 } as const;

/** Shows the map of the floor the character is on. */
export function MapView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, overlay, screens, t } = play;
		if (engine.place !== "floor") return null;
		let { height, width } = menuSpace(overlay.shown.device === "touch");
		let space = { width: width - AROUND.width, height: height - AROUND.height };
		return (
			<MapMenu
				id={id}
				t={t}
				floor={engine.floor}
				place={placeText(t, stratumOf(engine.seed, engine.floor, engine.progress.world))}
				map={mapFloor(engine, space)}
				isOverPause={screens.isOpen(PAUSE_ID)}
			/>
		);
	};
}

/** The map, which there is only on a floor. */
export const MAP_SCREEN: Screen = {
	id: MAP_ID,
	View: MapView,
	button: { keys: ["Tab"], pad: PAD.touchpad, touch: "map" },
	canOpen: ({ engine }) => engine.place === "floor",
	isPause: true,
	intents: { map: ({ screens }) => void screens.open(MAP_ID) },
};
