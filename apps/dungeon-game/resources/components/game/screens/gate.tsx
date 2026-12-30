/**
 * Where the Guild stops a character on the way down: the first floor closed to them, and the level that
 * opens it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Gate } from "~/app/services/game/growth/prayer";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { atMost } from "~/app/services/play/page";

import { GameDialog } from "../game-dialog";
import { Choice, Menu } from "../menu";
import { Heading, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the gate. */
const GATE_ID = "gate-window";

namespace GateWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		gate: Gate;
	}
}

/** Shows where the way down ends, and what opens it. */
export function GateWindow(handle: Handle<GateWindow.Props>) {
	return () => {
		let { gate, id, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="guild">
					<div mix={css({ inlineSize: atMost(212) })}>
						<Heading id={`${id}-title`}>{t("growth.gate.title")}</Heading>
						<p id={`${id}-about`} mix={css({ margin: `${px(5)} 0 ${px(7)}` })}>
							{gate.kind === "guild"
								? t("beginning.gate")
								: t("growth.gate.note", { floor: gate.floor, level: gate.level })}
						</p>
						<Menu>
							<Choice intent="back" autofocus>
								{t("gods.back")}
							</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the gate the character has just reached. */
export function GateView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { gate } = play.engine;
		return gate === null ? null : <GateWindow id={id} t={play.t} gate={gate} />;
	};
}

/** The end of the way down. */
export const GATE_SCREEN: Screen = {
	id: GATE_ID,
	View: GateView,
	isCalled: ({ engine }) => engine.gate !== null,
	opened: ({ sounds }) => sounds.play("refuse", 0.5),
	left: (play) => {
		play.engine.closeGate();
		void play.update();
	},
};
