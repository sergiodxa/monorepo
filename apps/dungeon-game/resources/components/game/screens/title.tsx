/**
 * The first screen of the game: continue, begin another game, see them all or change the options. The
 * playthrough played last gets ready behind it.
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

import { TitleScreen } from "../title-screen";

import { OPTIONS_ID } from "./options";

/** What the title says under its menu: what the code just entered did, or how to turn the sound on. */
function newsOf({ desk, overlay, silentText, t }: Play): string | null {
	if (desk.news === "cheats") return t("cheats.unlocked");
	if (desk.news !== null) return t(`gauge.${desk.news}`);
	return overlay.shown.silent ? silentText : null;
}

/** Shows the title of the game in progress. */
export function TitleView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { games, overlay, playthrough, settings, t, version } = play;
		let { device } = overlay.shown;
		return (
			<TitleScreen
				id={id}
				t={t}
				figure={playthrough.hasSave ? (playthrough.pictures?.walk.up[0] ?? null) : null}
				hasSave={playthrough.hasSave}
				optionsId={OPTIONS_ID}
				hasGames={games.hasAny}
				silent={newsOf(play)}
				version={version.name}
				isUpdated={version.isNews(playthrough.hasSave)}
				isBehind={version.isBehind}
				updatesHref={updatesHref(settings.language)}
				isTouch={device === "touch"}
				muted={settings.isSilenced}
			/>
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
		new: ({ games }) => void games.startNew(),
		games: ({ games }) => void games.see(),
	},
};
