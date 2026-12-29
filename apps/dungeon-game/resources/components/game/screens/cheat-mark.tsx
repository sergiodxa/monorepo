/**
 * The question before the first cheat of a playthrough, which goes in front of whichever of their screens
 * the cheat was used from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { MARK_ID } from "~/app/services/play/cheat-ids";

import { Question } from "../game-dialog";

import { answersOf } from "./cheat-answers";

/** Shows the question, once the cheats were found on this device. */
export function CheatMarkView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { settings, t } = play;
		if (settings.tricks === null) return null;
		return (
			<Question
				id={id}
				title={t("cheats.ask.title")}
				note={t("cheats.ask.note")}
				cancel={t("cheats.ask.cancel")}
				confirm={t("cheats.ask.confirm")}
				intent="cheat-accept"
			/>
		);
	};
}

/** The question before the first cheat. */
export const CHEAT_MARK_SCREEN: Screen = {
	id: MARK_ID,
	View: CheatMarkView,
	intents: answersOf([["cheat-accept", ({ desk }) => desk.accept()]]),
};
