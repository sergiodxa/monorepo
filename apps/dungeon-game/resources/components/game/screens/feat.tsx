/**
 * What the god asks to see on a new level, told right after it opens: the god says it their own way, and
 * under it is what counts and how many times. The page of the growth keeps it afterwards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Prayer } from "~/app/services/game/growth/prayer";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { askText, featText } from "~/app/services/play/growth-words";
import { atMost } from "~/app/services/play/page";
import { FEAT_ID } from "~/app/services/play/screen";
import { answerGod, prayerAt } from "~/app/services/play/worship";

import { GameDialog } from "../game-dialog";
import { GodPortrait } from "../god-portrait";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

namespace FeatWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		asking: Extract<Prayer, { step: "feat" }>;
	}
}

/** Shows what the god asks for, in their words and in plain ones. */
export function FeatWindow(handle: Handle<FeatWindow.Props>) {
	return () => {
		let { asking, id, t } = handle.props;
		let { feat, god, needed } = asking;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="god">
					<div mix={css({ display: "flex", gap: px(9), inlineSize: atMost(268) })}>
						<GodPortrait god={god} />
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>
								{t("growth.feats.title", { god: t(`gods.${god}.name`) })}
							</Heading>
							<div id={`${id}-about`}>
								<p mix={css({ margin: `${px(4)} 0 0` })}>{askText(t, god, feat)}</p>
								<p mix={css({ margin: `${px(5)} 0 ${px(6)}`, color: INK.gold })}>
									{featText(t, feat, { count: needed, done: 0 })}
								</p>
							</div>
							<Menu>
								<Choice intent="back" autofocus>
									{t("growth.statue.next")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the feat while the prayer in progress is at that step. */
export function FeatView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let asking = prayerAt(play, "feat");
		return asking === null ? null : <FeatWindow id={id} t={play.t} asking={asking} />;
	};
}

/** The feat of a new level. */
export const FEAT_SCREEN: Screen = {
	id: FEAT_ID,
	View: FeatView,
	isCalled: (play) => prayerAt(play, "feat") !== null,
	left: (play) => answerGod(play, false),
};
