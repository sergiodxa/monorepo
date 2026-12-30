/**
 * The games of this browser over the title: playing one, beginning another in a free place, choosing
 * the one a file takes or the place for the one it brings, and the questions before any is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";
import type { Slot } from "~/app/services/play/slots";

import { DELETE_ID, GAMES_ID, PLACE_ID, REPLACE_ID } from "~/app/services/play/games";
import { loadAgain } from "~/app/services/play/page";
import { slotOf } from "~/app/services/play/slots";

import { Question } from "../game-dialog";
import { GamesMenu } from "../games-menu";

/** Shows the list with its questions. */
export function GamesView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { games, t } = play;
		let number = games.asked;
		return (
			<>
				<GamesMenu
					id={id}
					t={t}
					places={games.places}
					portraitOf={(slot) => games.portraitOf(slot)}
					purpose={games.purpose}
				/>
				<Question
					id={PLACE_ID}
					title={t("games.replaceTitle", { number })}
					note={t("games.replacedNote")}
					cancel={t("title.cancel")}
					confirm={t("games.placeConfirm")}
					intent="replace-with-file"
				/>
				<Question
					id={REPLACE_ID}
					title={t("games.replaceTitle", { number })}
					note={t("games.replaceNote")}
					cancel={t("title.cancel")}
					confirm={t("games.replaceConfirm")}
					intent="replace-game"
				/>
				<Question
					id={DELETE_ID}
					title={t("games.deleteTitle", { number })}
					note={t("games.deleteNote")}
					cancel={t("title.cancel")}
					confirm={t("games.deleteConfirm")}
					intent="delete-game"
				/>
			</>
		);
	};
}

/** Does something with the place a button is about. */
function withSlot(button: HTMLButtonElement, act: (slot: Slot) => Promise<void>): void {
	let { erases, place } = button.dataset;
	let slot = slotOf(place ?? erases);
	if (slot !== null) void act(slot);
}

/** The list of the games. */
export const GAMES_SCREEN: Screen = {
	id: GAMES_ID,
	View: GamesView,
	left: ({ games }) => games.leave(),
	intents: {
		"pick-game": ({ games }, button) =>
			withSlot(button, async (slot) => {
				if (games.at(slot) === "newer") loadAgain();
				else await games.pick(slot);
			}),
		"ask-delete": ({ games }, button) => withSlot(button, (slot) => games.askDelete(slot)),
		"replace-with-file": ({ games }) => void games.place(),
		"replace-game": ({ games }) => void games.replace(),
		"delete-game": ({ games }) => void games.delete(),
	},
};
