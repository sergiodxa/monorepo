/**
 * The screen where a new character is made. Nothing is lost by leaving it: a game it replaces goes
 * only when the player begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { CREATION_ID } from "~/app/services/play/entrance";
import { RUN_ID } from "~/app/services/play/run";

import { CharacterCreation } from "../character-creation";
import { pickLook } from "../look-editor";
import { SIDES } from "../turntable";

/** Shows the character being created, while there is one. */
export function CreationView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { draft } = play.entrance;
		if (draft === null) return null;
		return (
			<CharacterCreation
				id={id}
				t={play.t}
				look={draft.look}
				wardrobe={draft.wardrobe}
				facing={draft.facing}
				hasPast={draft.past.length > 0}
			/>
		);
	};
}

/** The creation of a character. */
export const CREATION_SCREEN: Screen = {
	id: CREATION_ID,
	View: CreationView,
	left: ({ entrance }) => entrance.forget(),
	change: ({ entrance }, { checked, name, type, value }) => {
		if (entrance.draft === null) return;
		let side = SIDES.find((one) => name === "facing" && one === value);
		if (side !== undefined) entrance.turn(side);
		else {
			let picked = type === "checkbox" ? checked : value;
			void entrance.change(pickLook(entrance.draft.look, name, picked));
		}
	},
	intents: {
		shuffle: ({ entrance }) => void entrance.shuffle(),
		restore: ({ entrance }) => void entrance.restore(),
		begin: ({ run, screens }) => {
			run.choose();
			void screens.open(RUN_ID);
		},
	},
};
