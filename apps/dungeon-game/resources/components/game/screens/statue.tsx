/**
 * What the statue at home wrote: each attribute that grew, in letters, with a word of the god when the
 * next one is close, and on some mornings a hint. It opens after a prayer and leads to what the god asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Prayer } from "~/app/services/game/growth/prayer";
import type { GodId } from "~/app/services/game/types";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { featLeft } from "~/app/services/play/growth-words";
import { atMost } from "~/app/services/play/page";
import { answerGod, prayerAt } from "~/app/services/play/worship";

import { AttributeLetters } from "../attribute-letters";
import { GameDialog } from "../game-dialog";
import { GodPortrait } from "../god-portrait";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the statue. */
const STATUE_ID = "statue-window";

/** Seconds between one attribute and the next as they are written. */
const PACE = 0.18;

namespace StatueWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** Null for a character without a god, whose stone nobody has carved yet. */
		god: GodId | null;
		prayer: Extract<Prayer, { step: "written" }>;
		/** What the god still asks to see on this level, or null when it is done. */
		need?: string | null;
	}
}

/** What the god says: the hint of the day, or that a letter is close. The god speaks once each time. */
function wordsOf({ god, prayer, t }: StatueWindow.Props): string | null {
	if (god === null) return null;
	let { hint, written } = prayer;
	if (hint !== null) return t(`growth.hints.${god}.${hint.isMet ? "met" : hint.skill}`);
	let close = written.find(({ isClose }) => isClose);
	if (close === undefined) return null;
	return t(`growth.close.${god}`, { attribute: t(`attributes.${close.attribute}`) });
}

/** Shows what was written, one attribute after another. */
export function StatueWindow(handle: Handle<StatueWindow.Props>) {
	return () => {
		let { god, id, need = null, prayer, t } = handle.props;
		let words = wordsOf(handle.props);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice={god === null ? "game" : "god"}>
					<div mix={css({ display: "flex", gap: px(9), inlineSize: atMost(228) })}>
						{god === null ? null : <GodPortrait god={god} />}
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>
								{god === null
									? t("growth.statue.alone")
									: t("growth.statue.title", { god: t(`gods.${god}.name`) })}
							</Heading>
							<div id={`${id}-about`}>
								{prayer.written.length === 0 ? null : (
									<dl mix={css({ display: "grid", gap: px(2), margin: `${px(6)} 0 0` })}>
										{prayer.written.map((line, index) => (
											<div
												key={line.attribute}
												style={{ "--wait": `${0.15 + index * PACE}s` }}
												mix={css({
													display: "flex",
													"@media (prefers-reduced-motion: no-preference)": {
														animation: "statue-writes 0.2s steps(3, end) var(--wait) backwards",
													},
													"@keyframes statue-writes": {
														from: { opacity: "0", translate: `${px(-6)} 0` },
													},
												})}
											>
												<dt mix={css({ inlineSize: px(70), color: INK.quiet })}>
													{t(`attributes.${line.attribute}`)}
												</dt>
												<dd mix={css({ position: "relative", margin: "0" })}>
													<AttributeLetters t={t} of={line} />
												</dd>
											</div>
										))}
									</dl>
								)}
								{words === null ? null : (
									<p mix={css({ margin: `${px(6)} 0 0`, color: INK.gold })}>{words}</p>
								)}
								{need === null ? null : (
									<p mix={css({ margin: `${px(6)} 0 0`, color: INK.quiet })}>{need}</p>
								)}
							</div>
							<div mix={css({ marginBlockStart: px(6) })}>
								<Menu>
									<Choice intent="back" autofocus>
										{t("growth.statue.next")}
									</Choice>
								</Menu>
							</div>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows what the statue wrote in the prayer in progress. */
export function StatueView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let prayer = prayerAt(play, "written");
		if (prayer === null) return null;
		let { progress } = play.engine;
		return (
			<StatueWindow
				id={id}
				t={play.t}
				god={progress.god}
				prayer={prayer}
				need={featLeft(play.t, progress)}
			/>
		);
	};
}

/** The statue. */
export const STATUE_SCREEN: Screen = {
	id: STATUE_ID,
	View: StatueView,
	isCalled: (play) => prayerAt(play, "written") !== null,
	left: (play) => answerGod(play, false),
};
