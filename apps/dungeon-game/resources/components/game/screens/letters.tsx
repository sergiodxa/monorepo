/**
 * The letters of the adventurers, which open by themselves the morning they arrive and stay at hand in
 * the pause.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { atMost } from "~/app/services/play/page";

import { GameDialog } from "../game-dialog";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the letters. */
export const LETTERS_ID = "letters";

/** Shows every letter kept, the newest first and the new ones marked, with one way out. */
export function LettersView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { t, tidings } = play;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(236) })}>
						<Heading id={`${id}-title`}>{t("economy.letters.title")}</Heading>
						{tidings.letters.length > 0 ? null : (
							<p mix={css({ margin: `${px(5)} 0` })}>{t("economy.letters.none")}</p>
						)}
						<ul
							mix={css({
								display: "grid",
								gap: px(6),
								maxBlockSize: "48dvh",
								margin: `${px(5)} 0 ${px(6)}`,
								padding: "0",
								overflowY: "auto",
								overscrollBehavior: "contain",
								touchAction: "pan-y",
								listStyle: "none",
							})}
						>
							{tidings.letters.map((letter) => (
								<li key={letter.id}>
									<div mix={css({ display: "flex", gap: px(8), color: INK.quiet })}>
										{t("economy.letters.from", {
											name: t(`people.${letter.from}.name`),
											day: letter.day,
										})}
										{letter.isRead ? null : (
											<span mix={css({ color: INK.gold })}>{t("economy.letters.unread")}</span>
										)}
									</div>
									<p mix={css({ margin: "0" })}>{tidings.textOf(letter)}</p>
								</li>
							))}
						</ul>
						<Menu>
							<Choice intent="back" autofocus>
								{t("economy.letters.close")}
							</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** The letters. */
export const LETTERS_SCREEN: Screen = {
	id: LETTERS_ID,
	View: LettersView,
	isCalled: ({ tidings }) => tidings.calls === "letters",
	left: (play) => {
		play.tidings.putAway();
		void play.update();
	},
};
