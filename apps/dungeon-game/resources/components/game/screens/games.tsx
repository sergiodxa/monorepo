/**
 * The games of this browser over the title: playing one, beginning another, choosing the one a file takes,
 * and the question before one is deleted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";
import type { Slot } from "~/app/services/play/slots";

import { aboutGame } from "~/app/services/play/game-words";
import { DELETE_ID, GAMES_ID } from "~/app/services/play/games";
import { loadAgain } from "~/app/services/play/page";
import { slotOf } from "~/app/services/play/slots";

import { Question } from "../game-dialog";
import { GamesMenu } from "../games-menu";

/** Shows the list with its question, while the player is at the title: nothing of it is put together in a game. */
export function GamesView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { entrance, games, t } = play;
		if (!entrance.isOutside) return null;
		let asked = games.at(games.asked);
		return (
			<>
				<GamesMenu
					id={id}
					t={t}
					places={games.listed}
					last={games.next}
					purpose={games.purpose}
					isFull={games.isFull}
				/>
				<Question
					id={DELETE_ID}
					title={t(asked === "broken" ? "games.deleteBroken" : "games.deleteTitle")}
					note={aboutGame(t, asked, t("games.deleteNote"))}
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
		"delete-game": ({ games }) => void games.delete(),
	},
};
