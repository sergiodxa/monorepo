/**
 * The barber's, where the character has their hair and beard done again. It is the screen that made them, with
 * only what a barber can change; leaving without keeping it leaves them as they came in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { BARBER_PARTS } from "~/app/services/play/look-parts";

import { CharacterCreation } from "../character-creation";
import { Choice } from "../menu";

import { changeField, closePart, followPointer } from "./creation";

/** The dialog of the barber's. */
const BARBER_ID = "barber-chair";

/** Shows the character in the chair, while they are in it. */
export function BarberView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { entrance, overlay, t } = play;
		let { draft } = entrance;
		if (draft === null || !draft.isSeated) return null;
		return (
			<CharacterCreation
				id={id}
				t={t}
				title={t("neighborhood.places.barber.title")}
				note={t("neighborhood.places.barber.note")}
				parts={BARBER_PARTS}
				look={draft.look}
				tried={draft.tried}
				pictures={draft.pictures}
				part={draft.part}
				isOpen={draft.isOpen}
				facing={draft.facing}
				device={overlay.shown.device}
			>
				<Choice intent="keep-cut">{t("neighborhood.places.barber.keep")}</Choice>
				<Choice intent="back">{t("neighborhood.places.barber.leave")}</Choice>
			</CharacterCreation>
		);
	};
}

/** The barber's. Its parts and options answer to the screen that makes a character, which has the same ones. */
export const BARBER_SCREEN: Screen = {
	id: BARBER_ID,
	View: BarberView,
	isCalled: ({ engine }) => engine.isGrooming,
	opened: ({ entrance }) => entrance.sit(),
	stepBack: closePart,
	left: ({ engine, entrance }) => {
		entrance.forget();
		engine.closeBarber();
	},
	point: followPointer,
	change: changeField,
	intents: {
		"keep-cut": ({ engine, entrance, screens }) => {
			screens.close(BARBER_ID);
			void entrance.keepCut();
			engine.closeBarber();
		},
	},
};
