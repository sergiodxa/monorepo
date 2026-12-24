/**
 * The screen where a new character is made. Nothing is lost by leaving it: the saved playthrough goes
 * only when the player begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { RUN_ID } from "~/app/services/play/run";

import { CharacterCreation } from "../character-creation";
import { pickLook } from "../look-editor";

/** The dialog that creates a character. */
export const CREATION_ID = "character-creation";

/** Shows the character being created, while there is one. */
export function CreationView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { draft } = play.entrance;
		if (draft === null) return null;
		return <CharacterCreation id={id} t={play.t} look={draft.look} wardrobe={draft.wardrobe} />;
	};
}

/** The creation of a character. */
export const CREATION_SCREEN: Screen = {
	id: CREATION_ID,
	View: CreationView,
	left: ({ entrance }) => entrance.forget(),
	change: ({ entrance }, { name, value }) => {
		if (entrance.draft !== null) void entrance.change(pickLook(entrance.draft.look, name, value));
	},
	intents: {
		begin: ({ run, screens }) => {
			run.choose();
			void screens.open(RUN_ID);
		},
	},
};
