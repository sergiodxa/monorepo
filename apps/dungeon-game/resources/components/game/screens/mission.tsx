/**
 * The mission a god offers at the statue: what they want, what loses it, and the pointer on leaving it
 * for later, which keeps it offered.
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

/** The dialog of the mission. */
const MISSION_ID = "mission-window";

namespace MissionWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		god: GodId;
		/** The floor it waits on. */
		floor: number;
	}
}

/** Shows the offer, in the words of the god. */
export function MissionWindow(handle: Handle<MissionWindow.Props>) {
	return () => {
		let { floor, god, id, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="god">
					<div mix={css({ display: "flex", gap: px(9), inlineSize: atMost(268) })}>
						<GodPortrait god={god} />
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>{t(`growth.mission.${god}.title`)}</Heading>
							<div id={`${id}-about`}>
								<p mix={css({ margin: `${px(4)} 0 0` })}>
									{t(`growth.mission.${god}.offer`, { floor })}
								</p>
								<p mix={css({ margin: `${px(5)} 0 ${px(6)}`, color: INK.gold })}>
									{t(`growth.mission.${god}.rules`)}
								</p>
							</div>
							<Menu>
								<Choice intent="back" autofocus>
									{t("growth.mission.later")}
								</Choice>
								<Choice intent="take-mission">{t("growth.mission.accept")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the mission offered in the prayer in progress. */
export function MissionView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let offer = prayerAt(play, "offer");
		return offer === null ? null : (
			<MissionWindow id={id} t={play.t} god={offer.god} floor={offer.floor} />
		);
	};
}

/** The offer of the mission. */
export const MISSION_SCREEN: Screen = {
	id: MISSION_ID,
	View: MissionView,
	isCalled: (play) => prayerAt(play, "offer") !== null,
	left: (play) => answerGod(play, false),
	intents: {
		"take-mission": (play) => {
			play.screens.close(MISSION_ID);
			answerGod(play, true);
		},
	},
};
