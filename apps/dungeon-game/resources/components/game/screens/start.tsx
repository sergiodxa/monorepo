/**
 * How to begin a new game: making a character, or straight to the dungeon with one drawn at random. No
 * saved game changes until the new one begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { CREATION_ID, START_ID } from "~/app/services/play/entrance";
import { atMost } from "~/app/services/play/page";

import { GameDialog } from "../game-dialog";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

namespace Way {
	export interface Props {
		/** What it is about, under its name. */
		about: string;
		intent: string;
		autofocus?: boolean;
		children: RemixNode;
	}
}

/** One way to begin, with what it is like. */
function Way(handle: Handle<Way.Props>) {
	return () => {
		let { about, autofocus, children, intent } = handle.props;
		return (
			<div>
				<Menu>
					<Choice intent={intent} autofocus={autofocus}>
						{children}
					</Choice>
				</Menu>
				<p mix={css({ margin: `0 0 0 ${px(14)}`, color: INK.quiet })}>{about}</p>
			</div>
		);
	};
}

/** Shows the two ways. */
export function StartView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { t } = play;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ display: "grid", gap: px(5), inlineSize: atMost(212) })}>
						<Heading id={`${id}-title`}>{t("title.new")}</Heading>
						<Way intent="create-character" about={t("create.ways.createAbout")} autofocus>
							{t("create.ways.create")}
						</Way>
						<Way intent="quick-play" about={t("create.ways.quickAbout")}>
							{t("create.ways.quick")}
						</Way>
						<Menu>
							<Choice intent="back">{t("title.cancel")}</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Gets a character ready and shows them. */
async function create({ entrance, screens }: Play): Promise<void> {
	if (await entrance.prepare()) await screens.open(CREATION_ID);
}

/** The start of a new game, which going back from leaves for later. */
export const START_SCREEN: Screen = {
	id: START_ID,
	View: StartView,
	intents: {
		"create-character": (play) => void create(play),
		"quick-play": ({ entrance }) => void entrance.hurry(),
	},
};
