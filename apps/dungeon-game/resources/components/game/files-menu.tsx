/**
 * The window that takes a game to a file and brings one from a file, opened from the options, with a line
 * that says how the last one went.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { GamesNews } from "~/app/services/play/games";

import { atMost } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The field that opens the files of the device. */
export const FILE_FIELD = "game-file";

namespace FilesMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** Whether there is any game to copy. */
		hasGames: boolean;
		/** What there is to tell, or null for nothing. */
		news: GamesNews | null;
	}
}

/** Shows the window. The page answers its choices, and the `change` of its field. */
export function FilesMenu(handle: Handle<FilesMenu.Props>) {
	return () => {
		let { hasGames, id, news, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(206) })}>
						<Heading id={`${id}-title`}>{t("games.files")}</Heading>
						<p
							role="status"
							style={{ color: news === "copied" || news === "placed" ? INK.rise : "#ffa878" }}
							mix={css({ margin: "0", "&:not(:empty)": { marginBlockStart: px(3) } })}
						>
							{news === null ? null : t(`games.news.${news}`)}
						</p>
						<div mix={css({ marginBlockStart: px(5) })}>
							<Menu>
								<Choice intent="copy-game" isIdle={!hasGames} autofocus>
									{t("games.copy")}
								</Choice>
								<Choice intent="place-game">{t("games.bring")}</Choice>
								<Choice intent="back">{t("title.cancel")}</Choice>
							</Menu>
						</div>
						<input type="file" name={FILE_FIELD} accept=".json,application/json" hidden />
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
