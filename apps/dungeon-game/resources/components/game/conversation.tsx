/**
 * A conversation between two people, one line at a time: the other one on the left and the character
 * on the right, each under their own name. What nobody says has no name and goes in the middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Line, SceneId, Speaker } from "~/app/services/game/world/story";
import type { Drawing } from "~/resources/art/item";

import { SCENES } from "~/app/services/game/world/story";
import { sceneText } from "~/app/services/play/encounters";
import { atMost, NARROW } from "~/app/services/play/page";
import { faceOf } from "~/resources/art/faces";

import { FACE_ROOM, Speaking } from "./face";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** How each one's lines look. */
const VOICES = {
	them: { side: "start", color: INK.gold },
	you: { side: "end", color: "#8fe8ff" },
	narrator: { side: "center", color: INK.quiet },
} as const satisfies Record<Speaker, { side: string; color: string }>;

/** The room of the longest line, which keeps the window still from one line to the next. */
const ROWS = { wide: 3, narrow: 5 } as const;

namespace Conversation {
	export interface Props {
		id: string;
		t: I18n["t"];
		scene: SceneId;
		/** The line being read, from 0. */
		line: number;
		/** Whether it ends with choosing to fight or to walk away. */
		isChoice: boolean;
		/** The face of the character, as they look now. */
		own: Drawing;
	}
}

/**
 * Shows one line. The first answer of the last line is always the one that changes nothing, so pressing
 * through the lines too fast never starts a fight.
 */
export function Conversation(handle: Handle<Conversation.Props>) {
	return () => {
		let { id, isChoice, line, own, scene, t } = handle.props;
		let lines: ReadonlyArray<Line> = SCENES[scene];
		let isLast = line >= lines.length - 1;
		let said = lines[isLast ? lines.length - 1 : line]!;
		let { speaker } = said;
		let { color, side } = VOICES[speaker];
		let names = { them: t("story.name"), you: t("world.talk.you"), narrator: "" };
		let faces = { them: faceOf("noa"), you: own, narrator: null };
		return (
			<GameDialog id={id} labelledby={`${id}-line`}>
				<Panel voice={speaker === "narrator" ? "game" : "person"}>
					<div mix={css({ inlineSize: atMost(270 + FACE_ROOM) })}>
						<div
							id={`${id}-line`}
							role="status"
							aria-atomic="true"
							style={{ textAlign: side }}
							mix={css({ minBlockSize: px(12) })}
						>
							<Speaking face={faces[speaker]} side={speaker === "you" ? "end" : "start"}>
								<h2 style={{ color }} mix={css({ margin: "0", minBlockSize: px(12) })}>
									{names[speaker]}
								</h2>
								<p
									style={{ color: speaker === "narrator" ? color : INK.text }}
									mix={css({
										margin: `${px(2)} 0 ${px(6)}`,
										minBlockSize: px(12 * ROWS.wide),
										[NARROW]: { minBlockSize: px(12 * ROWS.narrow) },
									})}
								>
									{sceneText(t, scene, said)}
								</p>
							</Speaking>
						</div>
						<Menu>
							<Choice key="on" intent={isLast && isChoice ? "walk-away" : "next-line"} autofocus>
								{t(isLast ? `world.talk.${isChoice ? "walk" : "done"}` : "world.talk.next")}
							</Choice>
							{isLast && isChoice ? (
								<Choice key="fight" intent="fight">
									{t("world.talk.fight")}
								</Choice>
							) : null}
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
