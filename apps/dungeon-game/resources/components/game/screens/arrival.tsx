/**
 * The first thing a new character sees: what a first day is made of, in the order to do it, and that
 * there is a home to come back to. It opens once, right after the character is made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { atMost, SIDEWAYS } from "~/app/services/play/page";
import { ARRIVAL_ID } from "~/app/services/play/screen";

import { GameDialog } from "../game-dialog";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** What a first day is made of, in order. */
const STEPS = ["god", "guild", "dungeon"] as const;

namespace ArrivalWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
	}
}

/** Shows the steps of the first day, and the home. */
export function ArrivalWindow(handle: Handle<ArrivalWindow.Props>) {
	return () => {
		let { id, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(240), [SIDEWAYS]: { inlineSize: atMost(330) } })}>
						<Heading id={`${id}-title`}>{t("beginning.arrival.title")}</Heading>
						<div id={`${id}-about`}>
							<ol
								mix={css({
									display: "grid",
									gap: px(5),
									margin: `${px(5)} 0`,
									padding: "0",
									listStyle: "none",
									[SIDEWAYS]: { gap: px(2), marginBlock: px(3) },
								})}
							>
								{STEPS.map((step, index) => (
									<li key={step} mix={css({ display: "flex", gap: px(6) })}>
										<span aria-hidden="true" mix={css({ color: INK.gold })}>
											{index + 1}
										</span>
										<span>
											<span mix={css({ display: "block", color: INK.gold })}>
												{t(`beginning.arrival.${step}.name`)}
											</span>
											{t(`beginning.arrival.${step}.about`)}
										</span>
									</li>
								))}
							</ol>
							<p mix={css({ margin: `0 0 ${px(5)}`, color: INK.quiet })}>
								{t("beginning.arrival.home")}
							</p>
						</div>
						<Menu>
							<Choice intent="back" autofocus>
								{t("beginning.arrival.go")}
							</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the window over the church the character has just arrived at. */
export function ArrivalView(handle: Handle<ScreenProps>) {
	return () => <ArrivalWindow id={handle.props.id} t={handle.props.play.t} />;
}

/** The first day, told before it starts. */
export const ARRIVAL_SCREEN: Screen = {
	id: ARRIVAL_ID,
	View: ArrivalView,
	left: ({ notices, settings }) => notices.say(() => settings.t("notices.altars")),
};
