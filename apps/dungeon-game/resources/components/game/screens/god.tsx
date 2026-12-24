/**
 * The altar of a god, which opens when the character uses it and closes with the choice or without one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { GodMenu } from "../god-menu";

/** The dialog of the altar. */
const GOD_ID = "god-menu";

/** Shows the god of the altar in use, while there is one. */
export function GodView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, t } = play;
		if (engine.choosing === null) return null;
		return <GodMenu id={id} t={t} god={engine.choosing} chosen={engine.progress.god} />;
	};
}

/** The altar. */
export const GOD_SCREEN: Screen = {
	id: GOD_ID,
	View: GodView,
	isCalled: ({ engine }) => engine.choosing !== null,
	left: (play) => {
		play.engine.closeChoice();
		void play.update();
	},
	intents: {
		choose: (play) => {
			play.screens.close(GOD_ID);
			play.engine.chooseGod();
			play.playthrough.save();
			play.notices.clear();
			void play.update();
		},
	},
};
