/**
 * The moment the glow that gathers loot joins the character: what it does, that it only does that, and what
 * it looks like when there is no room for something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { atMost, SIDEWAYS } from "~/app/services/play/page";
import { GLOW_ICON } from "~/resources/art/glow";

import { GameDialog } from "../game-dialog";
import { GIVEN_STEP } from "../given";
import { LateChoice } from "../late-choice";
import { Heading, INK, Panel } from "../panel";
import { PixelIcon, px } from "../pixel-icon";

/** The dialog of the meeting. */
const MEETING_ID = "meeting-window";

namespace MeetingWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
	}
}

/** Tells what the glow does. */
export function MeetingWindow(handle: Handle<MeetingWindow.Props>) {
	return () => {
		let { id, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="glow">
					<div mix={css({ inlineSize: atMost(220), [SIDEWAYS]: { inlineSize: atMost(300) } })}>
						<div mix={css({ display: "flex", alignItems: "center", gap: px(7) })}>
							<PixelIcon grid={GLOW_ICON.grid} palette={GLOW_ICON.palette} />
							<Heading id={`${id}-title`}>{t("glow.title")}</Heading>
						</div>
						<div id={`${id}-about`} mix={css({ marginBlock: px(6), display: "grid", gap: px(4) })}>
							<p mix={css({ margin: "0" })}>{t("glow.joins")}</p>
							<p mix={css({ margin: "0" })}>{t("glow.gathers")}</p>
							<p mix={css({ margin: "0", color: INK.quiet })}>{t("glow.full")}</p>
						</div>
						<LateChoice wait={2 * GIVEN_STEP}>{t("glow.go")}</LateChoice>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the meeting, until the player goes on. */
export function MeetingView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		return play.engine.isMeeting ? <MeetingWindow id={id} t={play.t} /> : null;
	};
}

/** The meeting with the glow. */
export const MEETING_SCREEN: Screen = {
	id: MEETING_ID,
	View: MeetingView,
	isCalled: ({ engine }) => engine.isMeeting,
	left: (play) => {
		play.engine.closeMeeting();
		void play.update();
	},
};
