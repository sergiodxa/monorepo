/**
 * The first screen of the game: continue, begin again or change the options. The saved playthrough gets
 * ready behind it, and a new one is asked about first, since it takes that one's place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { loadAgain } from "~/app/services/play/page";
import { TITLE_ID } from "~/app/services/play/screen";
import { updatesHref } from "~/app/services/play/version";

import { Question } from "../game-dialog";
import { TitleScreen } from "../title-screen";

import { CREATION_ID } from "./creation";
import { OPTIONS_ID } from "./options";

/** The question before a new game takes the place of the saved one. */
const ERASE_ID = "erase-game";

/** What the title says under its menu: where the cheats just found are, or how to turn the sound on. */
function newsOf({ desk, overlay, silentText, t }: Play): string | null {
	if (desk.isNews) return t("cheats.unlocked");
	return overlay.shown.silent ? silentText : null;
}

/** Shows the title of the game in progress, with its question. */
export function TitleView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { overlay, playthrough, settings, t, version } = play;
		let { device } = overlay.shown;
		return (
			<>
				<TitleScreen
					id={id}
					t={t}
					figure={playthrough.pictures?.walk.up[0] ?? null}
					hasSave={playthrough.hasSave}
					optionsId={OPTIONS_ID}
					eraseId={ERASE_ID}
					silent={newsOf(play)}
					version={version.name}
					isUpdated={version.isNews(playthrough.hasSave)}
					isBehind={version.isBehind}
					updatesHref={updatesHref(settings.language)}
					isTouch={device === "touch"}
					muted={settings.isSilenced}
				/>
				<Question
					id={ERASE_ID}
					title={t("title.erase")}
					note={t("title.eraseNote")}
					cancel={t("title.cancel")}
					confirm={t("title.eraseConfirm")}
					intent="new"
				/>
			</>
		);
	};
}

/** The title, which has nothing behind it. */
export const TITLE_SCREEN: Screen = {
	id: TITLE_ID,
	View: TitleView,
	isFirst: true,
	intents: {
		continue: ({ entrance }) => entrance.enter(),
		update: () => loadAgain(),
		new: async ({ entrance, screens }) => {
			if (!(await entrance.prepare())) return;
			screens.close(ERASE_ID);
			await screens.open(CREATION_ID);
		},
	},
};
