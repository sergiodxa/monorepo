/**
 * The memorial of the church, which opens when the character stands before it and closes by stepping back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { MemorialMenu } from "../memorial-menu";

/** The dialog of the memorial. */
const MEMORIAL_ID = "memorial";

/** Shows the names once they are read, so the pointer opens on the first one. */
export function MemorialView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, memorial, playthrough, t } = play;
		if (!engine.isRemembering || memorial.entries === null) return null;
		return (
			<MemorialMenu
				id={id}
				t={t}
				entries={memorial.entries}
				chosen={memorial.chosen}
				pictures={memorial.pictures}
				arms={playthrough.artwork?.arms ?? null}
			/>
		);
	};
}

/** The memorial. */
export const MEMORIAL_SCREEN: Screen = {
	id: MEMORIAL_ID,
	View: MemorialView,
	isCalled: ({ engine }) => engine.isRemembering,
	opened: (play) => void play.memorial.read(),
	point: (play, button) => {
		if (button.name === "departed") play.memorial.show(button.value);
	},
	left: (play) => {
		play.engine.closeMemorial();
		play.memorial.leave();
		void play.update();
	},
};
