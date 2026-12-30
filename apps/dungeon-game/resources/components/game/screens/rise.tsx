/**
 * The question of the new level, once the mission is won: what starts again, what stays, and the pointer
 * on growing where they are, which can be answered again at any prayer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { GodId } from "~/app/services/game/types";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { atMost } from "~/app/services/play/page";
import { answerGod, prayerAt } from "~/app/services/play/worship";

import { GameDialog } from "../game-dialog";
import { GodPortrait } from "../god-portrait";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the rise. */
const RISE_ID = "rise-window";

namespace RiseWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		god: GodId;
	}
}

/** Asks whether to go up a level, in the words of the god. */
export function RiseWindow(handle: Handle<RiseWindow.Props>) {
	return () => {
		let { god, id, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="god">
					<div mix={css({ display: "flex", gap: px(9), inlineSize: atMost(268) })}>
						<GodPortrait god={god} />
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>{t("growth.rise.title")}</Heading>
							<div id={`${id}-about`}>
								<p mix={css({ margin: `${px(4)} 0 0` })}>{t(`growth.rise.${god}`)}</p>
								<p mix={css({ margin: `${px(5)} 0 ${px(6)}`, color: INK.quiet })}>
									{t("growth.rise.note")}
								</p>
							</div>
							<Menu>
								<Choice intent="back" autofocus>
									{t("growth.rise.later")}
								</Choice>
								<Choice intent="go-up">{t("growth.rise.confirm")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Asks while the prayer in progress is at that step. */
export function RiseView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let ask = prayerAt(play, "ask");
		return ask === null ? null : <RiseWindow id={id} t={play.t} god={ask.god} />;
	};
}

/** The question of the new level. */
export const RISE_SCREEN: Screen = {
	id: RISE_ID,
	View: RiseView,
	isCalled: (play) => prayerAt(play, "ask") !== null,
	left: (play) => answerGod(play, false),
	intents: {
		"go-up": (play) => {
			play.screens.close(RISE_ID);
			answerGod(play, true);
		},
	},
};
