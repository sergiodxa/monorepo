/**
 * What the smith tells whoever brings the first gem: what it is, what it does to a piece and how to use it.
 * It opens before the trade, once in a playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { GEMS } from "~/app/services/game/balance";
import { atMost, SIDEWAYS } from "~/app/services/play/page";
import { faceOf } from "~/resources/art/faces";
import { LOOT_ICONS, weaponIcon } from "~/resources/art/loot-icons";
import { TOUCH_ICONS } from "~/resources/art/touch";

import { FACE_ROOM, Speaking } from "../face";
import { GameDialog } from "../game-dialog";
import { Given, GIVEN_STEP } from "../given";
import { LateChoice } from "../late-choice";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the lesson. */
const GEMS_ID = "gems-window";

namespace GemsWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
	}
}

/** Shows what the smith knows of the gems. */
export function GemsWindow(handle: Handle<GemsWindow.Props>) {
	return () => {
		let { id, t } = handle.props;
		let { cost, update } = GEMS;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-says ${id}-about`}>
				<Panel voice="person">
					<div
						mix={css({
							inlineSize: atMost(300 + FACE_ROOM),
							[SIDEWAYS]: { inlineSize: atMost(350 + FACE_ROOM) },
						})}
					>
						<Speaking face={faceOf("keeper-smith")}>
							<Heading id={`${id}-title`}>{t("trade.keepers.smith.name")}</Heading>
							<p id={`${id}-says`} mix={css({ margin: `${px(3)} 0 0` })}>
								{t("gems.bruno.opens")}
							</p>
						</Speaking>
						<div id={`${id}-about`}>
							<ul
								mix={css({
									display: "grid",
									gap: px(3),
									margin: `${px(4)} 0`,
									padding: "0",
									listStyle: "none",
								})}
							>
								<Given icon={LOOT_ICONS.gem} name={t("gems.bruno.what")} order={0}>
									{t("gems.bruno.whatNote")}
								</Given>
								<Given
									icon={weaponIcon("long-sword", "steel")}
									name={t("gems.bruno.quality")}
									order={1}
								>
									{t("gems.bruno.qualityNote", cost)}
								</Given>
								<Given icon={TOUCH_ICONS.down} name={t("gems.bruno.floor")} order={2}>
									{t("gems.bruno.floorNote", { update })}
								</Given>
							</ul>
							<p mix={css({ margin: `0 0 ${px(5)}`, color: INK.gold })}>{t("gems.bruno.how")}</p>
						</div>
						<LateChoice wait={4 * GIVEN_STEP}>{t("gems.bruno.leave")}</LateChoice>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the lesson, until the character goes on to the trade. */
export function GemsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		return play.engine.isTaught ? <GemsWindow id={id} t={play.t} /> : null;
	};
}

/** The lesson about the gems. */
export const GEMS_SCREEN: Screen = {
	id: GEMS_ID,
	View: GemsView,
	isCalled: ({ engine }) => engine.isTaught,
	left: (play) => {
		play.engine.closeTeaching();
		void play.update();
	},
};
