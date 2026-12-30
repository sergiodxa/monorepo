/**
 * Something to read or to listen to: who says it or where it is written, and the words. It has a single
 * way out, so reading is never a decision.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Drawing } from "~/resources/art/item";
import type { Voice } from "~/resources/art/voices";

import { atMost } from "~/app/services/play/page";

import { FACE_ROOM, Speaking } from "./face";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace Reader {
	export interface Props {
		id: string;
		/** Who says it, or where it is written. */
		from: string;
		/** Whose words they are, which the frame tells. */
		voice: Voice;
		/** The face of whoever says it. What is written, or said by nobody with a body, has none. */
		face?: Drawing | null;
		/** What follows the words, as what was found. */
		note?: string;
		/** What the way out says. */
		close: string;
		children: RemixNode;
	}
}

/** Shows the words. The page takes its only choice as having read them. */
export function Reader(handle: Handle<Reader.Props>) {
	return () => {
		let { children, close, face = null, from, id, note, voice } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-from`} describedby={`${id}-text`}>
				<Panel voice={voice}>
					<div mix={css({ inlineSize: atMost(face === null ? 236 : 236 + FACE_ROOM) })}>
						<Speaking face={face}>
							<Heading id={`${id}-from`}>{from}</Heading>
							<div id={`${id}-text`}>
								<p mix={css({ margin: `${px(4)} 0 ${px(7)}` })}>{children}</p>
								{note === undefined ? null : (
									<p mix={css({ margin: `0 0 ${px(7)}`, color: INK.quiet })}>{note}</p>
								)}
							</div>
						</Speaking>
						<Menu>
							<Choice intent="back" autofocus>
								{close}
							</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
