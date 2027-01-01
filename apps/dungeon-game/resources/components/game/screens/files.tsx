/**
 * Copies of the games in files, over the options of the title: one goes out as it was last saved, and one
 * comes in beside the others, or in the place of the same game once the player says so.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { aboutGame } from "~/app/services/play/game-words";
import { FILES_ID, PLACE_ID } from "~/app/services/play/games";
import { isOpenable } from "~/app/services/play/slots";

import { FILE_FIELD, FilesMenu } from "../files-menu";
import { Question } from "../game-dialog";

/** Shows the window over the options, with its question. */
export function FilesView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { games, t } = play;
		let hasGames = games.places.some(({ kept }) => isOpenable(kept));
		return (
			<>
				<FilesMenu id={id} t={t} hasGames={hasGames} news={games.news} />
				<Question
					id={PLACE_ID}
					title={t("games.replaceTitle")}
					note={aboutGame(t, games.at(games.asked), t("games.replaceNote"))}
					cancel={t("title.cancel")}
					confirm={t("games.placeConfirm")}
					intent="replace-with-file"
				/>
			</>
		);
	};
}

/** The copies of the games. */
export const FILES_SCREEN: Screen = {
	id: FILES_ID,
	View: FilesView,
	change: ({ games }, field) => {
		let file = field.files?.[0];
		if (field.name !== FILE_FIELD || file === undefined) return;
		field.value = "";
		void games.take(file);
	},
	intents: {
		"game-files": ({ games }) => void games.seeFiles(),
		"copy-game": ({ games }) => void games.copy(),
		"replace-with-file": ({ games }) => void games.place(),
		"place-game": ({ games }, button) =>
			games.openFiles(
				button.closest("dialog")?.querySelector<HTMLInputElement>(`[name=${FILE_FIELD}]`) ?? null,
			),
	},
};
