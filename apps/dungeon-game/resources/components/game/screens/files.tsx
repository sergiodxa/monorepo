/**
 * Copies of the games in files, over the options of the title: one goes out as it was last saved, and one
 * comes in to the place the player chooses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { FILES_ID } from "~/app/services/play/games";
import { isOpenable } from "~/app/services/play/slots";

import { FILE_FIELD, FilesMenu } from "../files-menu";

/** Shows the window over the options. */
export function FilesView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { games, t } = play;
		let hasGames = games.places.some(({ kept }) => isOpenable(kept));
		return <FilesMenu id={id} t={t} hasGames={hasGames} news={games.news} />;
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
		"place-game": ({ games }, button) =>
			games.openFiles(
				button.closest("dialog")?.querySelector<HTMLInputElement>(`[name=${FILE_FIELD}]`) ?? null,
			),
	},
};
