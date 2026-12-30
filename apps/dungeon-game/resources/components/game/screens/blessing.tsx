/**
 * What the statue at home offers after a prayer: one blessing for the next trip. It opens on the answer
 * that leaves it for later.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { BLESSINGS } from "~/app/services/game/economy/state";
import { atMost } from "~/app/services/play/page";

import { GameDialog } from "../game-dialog";
import { Choice, Menu } from "../menu";
import { Heading, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the statue. */
const BLESSING_ID = "blessing-menu";

/** Shows today's blessings. */
export function BlessingView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { t, tidings } = play;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`}>
				<Panel voice="god">
					<div mix={css({ inlineSize: atMost(212) })}>
						<Heading id={`${id}-title`}>{t("economy.blessings.title")}</Heading>
						<p id={`${id}-note`} mix={css({ margin: `${px(5)} 0 ${px(7)}` })}>
							{t("economy.blessings.note")}
						</p>
						<Menu>
							<Choice intent="back" autofocus>
								{t("economy.blessings.later")}
							</Choice>
							{tidings.blessings.map((blessing) => (
								<Choice key={blessing} intent={`bless-${blessing}`}>
									{t(`economy.blessings.${blessing}`)}
								</Choice>
							))}
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** The blessings of the statue. */
export const BLESSING_SCREEN: Screen = {
	id: BLESSING_ID,
	View: BlessingView,
	isCalled: ({ tidings }) => tidings.calls === "blessing",
	left: (play) => {
		play.tidings.calls = null;
		void play.update();
	},
	intents: Object.fromEntries(
		BLESSINGS.map((blessing) => [
			`bless-${blessing}`,
			({ screens, tidings }) => {
				screens.close(BLESSING_ID);
				tidings.bless(blessing);
			},
		]),
	),
};
